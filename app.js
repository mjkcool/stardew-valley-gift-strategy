// Gift content lives directly in contents/*.html; this file controls the UI.
async function initializeApp() {
  const tablist = document.querySelector('.tabs');
  const content = document.querySelector('#content');
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const mobile = window.matchMedia('(max-width: 767px)');
  const panels = await Promise.all(tabs.map(async tab => {
    const response = await fetch(tab.dataset.panel);
    if (!response.ok) throw new Error(`${tab.dataset.panel}: HTTP ${response.status}`);
    const template = document.createElement('template');
    template.innerHTML = await response.text();
    const panel = template.content.firstElementChild;
    if (!panel?.matches('section.panel') || panel.id !== tab.getAttribute('aria-controls')) {
      throw new Error(`Invalid character panel: ${tab.dataset.panel}`);
    }
    return panel;
  }));
  let activeIndex = 0;
  panels.forEach((panel, index) => { panel.hidden = index !== 0; });
  content.replaceChildren(...panels);
  content.addEventListener('error', event => {
    if (event.target.matches('img.gift-icon')) event.target.hidden = true;
  }, true);

  const languagePicker = document.querySelector('.language');
  const languageToggle = languagePicker.querySelector('summary');
  const portraitCredit = document.querySelector('#portrait-credit');
  function setLanguage(language) {
    // Both translations are authored in each HTML file; only visibility changes.
    for (const container of [tablist, content]) {
      container.querySelectorAll('[lang="ko"], [lang="en"]').forEach(element => {
        element.hidden = element.lang !== language;
      });
    }
    document.documentElement.lang = language;
    portraitCredit.textContent = language === 'en' ? 'Portraits' : '초상화';
    portraitCredit.lang = language;
  }
  languagePicker.addEventListener('change', event => {
    if (event.target.name !== 'language') return;
    setLanguage(event.target.value);
    languagePicker.open = false;
    languageToggle.focus();
  });
  setLanguage(document.querySelector('input[name="language"]:checked').value);
  document.addEventListener('click', event => {
    if (!languagePicker.contains(event.target)) languagePicker.open = false;
  });
  languagePicker.addEventListener('keydown', event => {
    if (event.key === 'Escape' && languagePicker.open) {
      event.preventDefault();
      languagePicker.open = false;
      languageToggle.focus();
    }
  });
  function selectTab(index, focus = false) {
    tabs[activeIndex].setAttribute('aria-selected', 'false');
    tabs[activeIndex].tabIndex = -1;
    panels[activeIndex].hidden = true;
    activeIndex = index;
    tabs[index].setAttribute('aria-selected', 'true');
    tabs[index].tabIndex = 0;
    panels[index].hidden = false;
    if (focus) tabs[index].focus();
  }
  tabs.forEach((tab, index) => tab.addEventListener('click', () => selectTab(index)));
  tablist.addEventListener('keydown', event => {
    if (!event.target.closest('[role="tab"]')) return;
    let next = activeIndex;
    const last = tabs.length - 1;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else if (event.key === 'ArrowDown') next = mobile.matches ? Math.min(last, activeIndex + 4) : (activeIndex + 1) % tabs.length;
    else if (event.key === 'ArrowUp') next = mobile.matches ? Math.max(0, activeIndex - 4) : (activeIndex + last) % tabs.length;
    else if (mobile.matches && event.key === 'ArrowRight') next = (activeIndex + 1) % tabs.length;
    else if (mobile.matches && event.key === 'ArrowLeft') next = (activeIndex + last) % tabs.length;
    else return;
    event.preventDefault();
    selectTab(next, true);
  });
  function syncOrientation() {
    tablist.setAttribute('aria-orientation', mobile.matches ? 'horizontal' : 'vertical');
  }
  mobile.addEventListener('change', syncOrientation);
  syncOrientation();
  content.setAttribute('aria-busy', 'false');
}

const appReady = initializeApp().catch(error => {
  const content = document.querySelector('#content');
  const message = document.createElement('p');
  message.className = 'data-status';
  message.setAttribute('role', 'alert');
  message.textContent = location.protocol === 'file:'
    ? '인물 본문을 불러오려면 로컬 HTTP 서버로 실행해 주세요. 프로젝트 폴더에서 python3 -m http.server 8000 실행 후 http://localhost:8000 을 열어 주세요.'
    : '인물 본문을 불러오지 못했습니다. contents 폴더의 HTML 파일을 확인하고 새로고침해 주세요.';
  document.querySelector('.tabs').replaceChildren();
  content.replaceChildren(message);
  content.setAttribute('aria-busy', 'false');
  console.error('Failed to load character panels:', error);
});
