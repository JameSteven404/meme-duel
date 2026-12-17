// Keep the web game's 11-language preference independent of this bilingual page.
const toggle = document.querySelector('#language');
const items = [...document.querySelectorAll('[data-en]')].map(node => ({
  node, vi: node.textContent, href: node.getAttribute('href'),
}));
const title = document.title;
const description = document.querySelector('meta[name="description"]');
const viDescription = description.content;
const images = [...document.querySelectorAll('img[data-alt]')].map(node => ({ node, vi: node.alt }));
const query = new URLSearchParams(location.search);
const language = query.get('lang');
let preferred = navigator.language.startsWith('vi') ? 'vi' : 'en';
try { preferred = localStorage.getItem('meme-duel:language') || preferred; } catch {}
function setLanguage(en) {
  document.documentElement.lang = en ? 'en' : 'vi';
  document.title = en ? 'Meme Duel · Duel with memes' : title;
  description.content = en
    ? 'Learn your first two moves, play the web demo or download Meme Duel for Windows and invite a friend over LAN.'
    : viDescription;
  for (const { node, vi, href } of items) {
    node.textContent = en ? node.dataset.en : vi;
    if (node.dataset.enUrl) node.href = en ? node.dataset.enUrl : href;
  }
  for (const { node, vi } of images) node.alt = en ? node.dataset.alt : vi;
  toggle.lang = en ? 'vi' : 'en';
  toggle.textContent = en ? 'Tiếng Việt' : 'English';
}
setLanguage(language === 'vi' || language === 'en' ? language === 'en' : preferred !== 'vi');
toggle.hidden = false;
toggle.onclick = () => {
  setLanguage(document.documentElement.lang !== 'en');
  query.set('lang', document.documentElement.lang);
  history.replaceState(null, '', '?' + query + location.hash);
};
const caption = document.querySelector('figcaption');
caption.hidden = false;
const controls = caption.querySelectorAll('button');
for (const control of controls) {
  control.onclick = () => {
    for (const item of controls) {
      item.setAttribute('aria-pressed', String(item === control));
      document.getElementById(item.getAttribute('aria-controls')).hidden = item !== control;
    }
  };
}

// Enhance the inline links only when scripting is available.
const menu = document.querySelector('#menu');
const links = document.querySelector('#links');
const compact = matchMedia('(max-width: 1100px)');
function showNavigation(expanded) {
  menu.hidden = !compact.matches;
  menu.setAttribute('aria-expanded', String(expanded));
  links.hidden = compact.matches && !expanded;
}
showNavigation(false);
compact.addEventListener('change', () => showNavigation(false));
menu.onclick = () => showNavigation(links.hidden);
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && !links.hidden && compact.matches) showNavigation(false);
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header') && !links.hidden && compact.matches) showNavigation(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && compact.matches && !links.hidden) {
    showNavigation(false);
    menu.focus();
  }
});

function revealAnswer() {
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}
revealAnswer();
window.addEventListener('hashchange', revealAnswer);
for (const link of document.querySelectorAll('a[href="#dll"], a[href="#lan"]')) {
  link.onclick = () => { document.getElementById(link.hash.slice(1)).open = true; };
}

const quiz = document.querySelector('#quiz');
const choices = quiz.querySelectorAll('button');
const feedback = quiz.querySelectorAll('[role="status"] p');
quiz.hidden = false;
for (const choice of choices) {
  choice.onclick = () => {
    for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
    const result = choice.hasAttribute('data-answer') ? 2 : 1;
    feedback.forEach((message, index) => { message.hidden = index !== result; });
  };
}
