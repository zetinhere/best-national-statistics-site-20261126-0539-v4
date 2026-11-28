// The World Ledger — hash router. Every page is a link; every control works.
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.
import { home, country, compare, rankings, records, stories, about, missing } from './views.js';

const app = document.getElementById('app');
const navLinks = [...document.querySelectorAll('[data-nav]')];
const search = document.getElementById('q');
const datalist = document.getElementById('country-list');

import { COUNTRIES } from './data-latest.js';
datalist.innerHTML = COUNTRIES.map((c) => `<option value="${c.name}">`).join('');
search.addEventListener('change', () => {
  const found = COUNTRIES.find((c) => c.name.toLowerCase() === search.value.trim().toLowerCase());
  if (found) {
    location.hash = `#/country/${found.code}`;
    search.value = '';
  }
});

function setActive(section) {
  for (const a of navLinks) a.classList.toggle('active', a.dataset.nav === section);
}

async function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  const [path, query] = hash.slice(2).split('?');
  const params = new URLSearchParams(query || '');
  const parts = path.split('/').filter(Boolean);
  try {
    if (parts.length === 0) {
      setActive('home');
      app.innerHTML = await home();
    } else if (parts[0] === 'country' && parts[1]) {
      setActive('');
      app.innerHTML = await country(parts[1].toUpperCase());
    } else if (parts[0] === 'compare') {
      setActive('compare');
      app.innerHTML = compare(params);
    } else if (parts[0] === 'rankings') {
      setActive('rankings');
      app.innerHTML = await rankings(params);
    } else if (parts[0] === 'records') {
      setActive('records');
      app.innerHTML = records();
    } else if (parts[0] === 'stories') {
      setActive('stories');
      app.innerHTML = await stories();
    } else if (parts[0] === 'about') {
      setActive('about');
      app.innerHTML = about();
    } else {
      setActive('');
      app.innerHTML = missing();
    }
  } catch (err) {
    app.innerHTML = `<div class="notfound"><h1>The presses stopped</h1><p>This page could not be set: ${err.message}</p><p><a href="#/">Back to the front page &rarr;</a></p></div>`;
  }
  document.title = `The World Ledger — National Statistics`;
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
