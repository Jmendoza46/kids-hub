/**
 * Main app entry point - hash router, screen rendering, name prompt.
 */

import { getKidName, setKidName, getAllProgress } from './state.js';
import { renderHome } from './screens/home.js';
import { renderProgress } from './screens/progress.js';
import { renderSettings, attachSettingsListeners } from './screens/settings.js';
import { isSyncEnabled, syncAllSubjects } from './sync.js';

const appEl = document.getElementById('app');
const totalStarsEl = document.getElementById('total-stars');
const tabs = document.querySelectorAll('.tab');

// ===== Router =====

function getRoute() {
  const hash = window.location.hash || '#/home';
  if (hash.startsWith('#/progress')) return 'progress';
  if (hash.startsWith('#/settings')) return 'settings';
  return 'home';
}

function updateTabs(route) {
  tabs.forEach((tab) => {
    const tabRoute = tab.getAttribute('data-tab');
    if (tabRoute === route) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });
}

function updateTotalStars() {
  const data = getAllProgress();
  totalStarsEl.textContent = data.totalStars;
}

function render() {
  const route = getRoute();
  updateTabs(route);
  updateTotalStars();

  switch (route) {
    case 'progress':
      appEl.innerHTML = renderProgress();
      break;
    case 'settings':
      appEl.innerHTML = renderSettings();
      attachSettingsListeners(refreshApp);
      break;
    default:
      appEl.innerHTML = renderHome();
      break;
  }
}

function refreshApp() {
  updateTotalStars();
  // Only re-render topbar name if on home
  const route = getRoute();
  if (route === 'home') {
    appEl.innerHTML = renderHome();
  }
}

// ===== Name Prompt =====

function showNamePrompt() {
  const prompt = document.createElement('div');
  prompt.className = 'name-prompt';
  prompt.innerHTML = `
    <div class="name-prompt-box">
      <div class="name-prompt-emoji">&#127891;</div>
      <div class="name-prompt-title">Welcome to My Learning Hub!</div>
      <div class="name-prompt-sub">What's your name?</div>
      <input
        type="text"
        id="prompt-name-input"
        class="name-prompt-input"
        placeholder="Your name"
        maxlength="30"
        autocomplete="off"
        autofocus
      />
      <button id="prompt-name-btn" class="name-prompt-btn" disabled>
        Let's Go!
      </button>
    </div>
  `;

  document.body.appendChild(prompt);

  const input = document.getElementById('prompt-name-input');
  const btn = document.getElementById('prompt-name-btn');

  input.addEventListener('input', () => {
    btn.disabled = input.value.trim().length === 0;
  });

  function submit() {
    const value = input.value.trim();
    if (value.length === 0) return;
    setKidName(value);
    if (prompt.parentNode) {
      prompt.parentNode.removeChild(prompt);
    }
    render();
  }

  btn.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submit();
  });

  // Focus after animation
  setTimeout(() => input.focus(), 500);
}

// ===== Init =====

function init() {
  // Check if name is set
  const name = getKidName();
  if (!name) {
    showNamePrompt();
  }

  // Set default route
  if (!window.location.hash) {
    window.location.hash = '#/home';
  }

  render();

  window.addEventListener('hashchange', render);

  // Re-read companion app data when page becomes visible again
  // Also trigger a background sync if enabled
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      render();
      if (isSyncEnabled()) {
        syncAllSubjects(getAllProgress).catch(() => {});
      }
    }
  });
}

// ===== Service Worker Registration =====

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((err) => {
    console.error('SW registration failed:', err);
  });
}

init();
