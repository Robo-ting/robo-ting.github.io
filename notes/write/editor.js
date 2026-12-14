(() => {
  const storageKey = 'robo-ting.notes.draft.v1';
  const form = document.getElementById('note-form');
  const fieldset = document.getElementById('note-fields');
  const status = document.getElementById('note-status');
  const reset = document.getElementById('note-reset');
  const fields = {
    title: document.getElementById('note-title'),
    date: document.getElementById('note-date'),
    topic: document.getElementById('note-topic'),
    thought_label: document.getElementById('note-thought'),
    body: document.getElementById('note-body'),
  };
  const dateFormatter = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  function todayInShanghai() {
    const parts = dateFormatter.formatToParts(new Date());
    const year = parts.find(part => part.type === 'year').value;
    const month = parts.find(part => part.type === 'month').value;
    const day = parts.find(part => part.type === 'day').value;
    return [year, month, day].join('-');
  }

  function newDraftId() {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  function showStatus(message, kind = '') {
    if (status.textContent !== message) {
      status.textContent = message;
    }
    status.dataset.kind = kind;
  }

  let lastSaved = null;
  let savedDraft = null;
  let storageAvailable = true;
  let anotherTabUpdated = false;
  try {
    lastSaved = localStorage.getItem(storageKey);
  } catch {
    storageAvailable = false;
  }
  try {
    savedDraft = JSON.parse(lastSaved);
  } catch {
    // The editor can overwrite a malformed saved draft once the user types.
  }

  let draftId = /^[0-9a-f]{16}$/.test(savedDraft?.id) ? savedDraft.id : newDraftId();
  fields.date.value = todayInShanghai();
  fields.date.max = fields.date.value;
  for (const [key, field] of Object.entries(fields)) {
    if (typeof savedDraft?.[key] === 'string') {
      field.value = savedDraft[key];
    }
  }

  function currentDraft() {
    const values = Object.fromEntries(
      Object.entries(fields).map(([key, field]) => [key, field.value]),
    );
    return { id: draftId, ...values };
  }

  const storageWarning = '当前浏览器无法保存草稿。请下载 Markdown，再离开页面。';
  const conflictWarning = '另一个页面更新了本地草稿。此页仍可下载，刷新后可载入已保存的版本。';

  function saveDraft() {
    if (anotherTabUpdated) {
      return conflictWarning;
    }

    const serialized = JSON.stringify(currentDraft());
    try {
      if (localStorage.getItem(storageKey) !== lastSaved) {
        anotherTabUpdated = true;
        draftId = newDraftId();
        return conflictWarning;
      }
      localStorage.setItem(storageKey, serialized);
      lastSaved = serialized;
      return '';
    } catch {
      return storageWarning;
    }
  }

  function quoteYaml(value) {
    return JSON.stringify(value).replace(/[\u007f-\u009f\u2028\u2029\ufeff\ufffe\uffff]/gu, character =>
      '\\u' + character.charCodeAt(0).toString(16).padStart(4, '0'),
    );
  }

  function createMarkdown(draft) {
    const frontMatter = [
      '---',
      'title: ' + quoteYaml(draft.title.trim()),
      'date: ' + quoteYaml(draft.date + ' 00:00:00 +0800'),
    ];
    if (draft.thought_label.trim()) {
      frontMatter.push('thought_label: ' + quoteYaml(draft.thought_label.trim()));
    }
    if (draft.topic) {
      frontMatter.push('topic: ' + quoteYaml(draft.topic));
    }
    const body = draft.body.endsWith('\n') ? draft.body : draft.body + '\n';
    return [...frontMatter, '---', '', body].join('\n');
  }

  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    const warning = saveDraft();
    showStatus(warning || '草稿已保存在当前浏览器。', warning ? 'warning' : '');
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    fields.date.max = todayInShanghai();
    fields.title.setCustomValidity(fields.title.value.trim() ? '' : '请输入随笔标题。');
    fields.body.setCustomValidity(fields.body.value.trim() ? '' : '请输入随笔正文。');
    if (!form.reportValidity()) {
      return;
    }

    const warning = saveDraft();
    const draft = currentDraft();
    const url = URL.createObjectURL(new Blob([createMarkdown(draft)], {
      type: 'text/markdown;charset=utf-8',
    }));
    const link = document.createElement('a');
    link.href = url;
    link.download = [draft.date, 'note', draft.id].join('-') + '.md';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    showStatus('Markdown 已生成，可在 GitHub 上传。' + (warning ? ' ' + warning : ''), warning ? 'warning' : '');
  });

  reset.addEventListener('click', () => {
    const { title, date, topic, thought_label, body } = currentDraft();
    const today = todayInShanghai();
    if ((title || date !== today || topic || thought_label || body) && !window.confirm('清空当前草稿？请先下载你想保留的内容。')) {
      return;
    }

    form.reset();
    for (const field of Object.values(fields)) {
      field.setCustomValidity('');
    }
    fields.date.value = today;
    fields.date.max = today;
    draftId = newDraftId();
    const warning = saveDraft();
    showStatus('草稿已清空。' + (warning ? ' ' + warning : ''), warning ? 'warning' : '');
    fields.title.focus();
  });

  fieldset.disabled = false;
  if (!storageAvailable) {
    showStatus(storageWarning, 'warning');
  } else if (savedDraft) {
    showStatus('已载入当前浏览器的草稿。');
  }
})();
