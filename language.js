const locale = new URLSearchParams(window.location.search).get('lang') === 'en' ? 'en' : 'zh';
const isEnglish = locale === 'en';

document.documentElement.dataset.locale = locale;
document.documentElement.lang = isEnglish ? 'en' : 'zh-CN';
document.title = isEnglish ? 'Weiting Wang · Robotics & Embodied AI' : '王尉廷 · 具身智能与机器人';

document.addEventListener('DOMContentLoaded', () => {
  document.querySelector('.site-nav').setAttribute('aria-label', isEnglish ? 'Primary navigation' : '页面导航');

  // Preserve the current section when sharing the page in the other language.
  const switchLink = document.querySelector(`[data-switch="${isEnglish ? 'zh' : 'en'}"]`);
  const updateSwitchLink = () => {
    const destination = new URL(window.location.href);
    if (isEnglish) {
      destination.searchParams.delete('lang');
    } else {
      destination.searchParams.set('lang', 'en');
    }
    switchLink.href = destination.href;
  };
  updateSwitchLink();
  window.addEventListener('hashchange', updateSwitchLink);
});
