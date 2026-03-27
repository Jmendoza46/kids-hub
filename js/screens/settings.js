/**
 * Settings screen - Sync setup, name, reset progress.
 */

import { getKidName, setKidName, getAllProgress, resetAllProgress } from '../state.js';
import {
  getSyncConfig,
  setSyncConfig,
  isSyncEnabled,
  generateFamilyCode,
  syncAllSubjects,
  getLastSyncTime,
} from '../sync.js';

export function renderSettings() {
  const name = getKidName();
  const config = getSyncConfig();
  const lastSync = getLastSyncTime();
  const lastSyncDisplay = lastSync
    ? formatLastSync(lastSync)
    : 'Not synced yet';
  const syncStatusClass = isSyncEnabled() ? 'enabled' : 'disabled';

  return `
    <div class="screen-enter">
      <div class="settings-title">Settings</div>

      <div class="settings-section">
        <div class="settings-section-title">Cloud Sync</div>
        <p class="settings-description">
          Sync learning progress to the cloud so parents can track from any device.
        </p>

        <div class="sync-status-row">
          <span class="sync-dot ${syncStatusClass}"></span>
          <span class="sync-status-text">${isSyncEnabled() ? 'Sync enabled' : 'Not configured'}</span>
          <span class="sync-last-time">${lastSyncDisplay}</span>
        </div>

        <label class="settings-label" for="sync-family-code">Family Code</label>
        <div class="sync-code-row">
          <input
            type="text"
            id="sync-family-code"
            class="settings-input sync-code-input"
            placeholder="e.g. ABC123"
            value="${escapeAttr(config.familyCode)}"
            maxlength="6"
            autocomplete="off"
          />
          <button id="generate-code-btn" class="settings-btn-small">Generate</button>
        </div>

        <label class="settings-label" for="sync-kid-name">Kid's Name</label>
        <input
          type="text"
          id="sync-kid-name"
          class="settings-input"
          placeholder="Enter kid's name"
          value="${escapeAttr(config.kidName || name)}"
          maxlength="30"
          autocomplete="off"
        />

        <label class="settings-label" for="sync-supabase-url">Supabase URL</label>
        <input
          type="url"
          id="sync-supabase-url"
          class="settings-input"
          placeholder="https://xxxxx.supabase.co"
          value="${escapeAttr(config.supabaseUrl)}"
          autocomplete="off"
        />

        <label class="settings-label" for="sync-supabase-key">Supabase Key</label>
        <input
          type="password"
          id="sync-supabase-key"
          class="settings-input"
          placeholder="Your anon/public key"
          value="${escapeAttr(config.supabaseKey)}"
          autocomplete="off"
        />

        <div class="sync-toggle-row">
          <span class="sync-toggle-label">Enable Sync</span>
          <label class="toggle-switch">
            <input type="checkbox" id="sync-enabled-toggle" ${config.enabled ? 'checked' : ''} />
            <span class="toggle-slider"></span>
          </label>
        </div>

        <button id="sync-now-btn" class="settings-btn sync" ${!isSyncEnabled() ? 'disabled' : ''}>
          &#9729; Sync Now
        </button>
        <div id="sync-status" class="share-status"></div>
      </div>

      <div class="settings-section">
        <div class="settings-section-title">Your Name</div>
        <input
          type="text"
          id="name-input"
          class="settings-input"
          placeholder="Enter your name"
          value="${escapeAttr(name)}"
          maxlength="30"
          autocomplete="off"
        />
      </div>

      <div class="settings-section">
        <div class="settings-section-title">Danger Zone</div>
        <button id="reset-btn" class="settings-btn danger">
          &#128465; Reset All Progress
        </button>
      </div>
    </div>
  `;
}

export function attachSettingsListeners(refreshApp) {
  const nameInput = document.getElementById('name-input');
  const resetBtn = document.getElementById('reset-btn');

  // Sync config inputs
  const familyCodeInput = document.getElementById('sync-family-code');
  const generateCodeBtn = document.getElementById('generate-code-btn');
  const kidNameInput = document.getElementById('sync-kid-name');
  const supabaseUrlInput = document.getElementById('sync-supabase-url');
  const supabaseKeyInput = document.getElementById('sync-supabase-key');
  const enabledToggle = document.getElementById('sync-enabled-toggle');
  const syncNowBtn = document.getElementById('sync-now-btn');

  // Name input (hub display name)
  if (nameInput) {
    let saveTimeout = null;
    nameInput.addEventListener('input', () => {
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => {
        setKidName(nameInput.value);
        refreshApp();
      }, 400);
    });
  }

  // Sync config — save on change with debounce
  const syncInputs = [
    { el: familyCodeInput, field: 'familyCode', transform: (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '') },
    { el: kidNameInput, field: 'kidName' },
    { el: supabaseUrlInput, field: 'supabaseUrl' },
    { el: supabaseKeyInput, field: 'supabaseKey' },
  ];

  syncInputs.forEach(({ el, field, transform }) => {
    if (!el) return;
    let timeout = null;
    el.addEventListener('input', () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const value = transform ? transform(el.value) : el.value.trim();
        if (transform) el.value = value;
        setSyncConfig({ [field]: value });
        updateSyncNowButton();
      }, 300);
    });
  });

  // Generate family code
  if (generateCodeBtn) {
    generateCodeBtn.addEventListener('click', () => {
      const code = generateFamilyCode();
      if (familyCodeInput) familyCodeInput.value = code;
      setSyncConfig({ familyCode: code });
      updateSyncNowButton();
    });
  }

  // Enable toggle
  if (enabledToggle) {
    enabledToggle.addEventListener('change', () => {
      setSyncConfig({ enabled: enabledToggle.checked });
      updateSyncNowButton();
      updateSyncStatusDot();
    });
  }

  // Sync now
  if (syncNowBtn) {
    syncNowBtn.addEventListener('click', () => handleSyncNow());
  }

  // Reset
  if (resetBtn) {
    resetBtn.addEventListener('click', () => handleReset(refreshApp));
  }
}

function updateSyncNowButton() {
  const btn = document.getElementById('sync-now-btn');
  if (btn) {
    btn.disabled = !isSyncEnabled();
  }
}

function updateSyncStatusDot() {
  const dot = document.querySelector('.sync-dot');
  const text = document.querySelector('.sync-status-text');
  if (dot) {
    const enabled = isSyncEnabled();
    dot.className = `sync-dot ${enabled ? 'enabled' : 'disabled'}`;
    if (text) {
      text.textContent = enabled ? 'Sync enabled' : 'Not configured';
    }
  }
}

async function handleSyncNow() {
  const statusEl = document.getElementById('sync-status');
  const btn = document.getElementById('sync-now-btn');

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Syncing...';
  }

  try {
    const success = await syncAllSubjects(getAllProgress);
    if (success) {
      showStatus(statusEl, 'success', 'Synced successfully!');
      // Update last sync display
      const timeEl = document.querySelector('.sync-last-time');
      if (timeEl) {
        timeEl.textContent = formatLastSync(new Date().toISOString());
      }
    } else {
      showStatus(statusEl, 'error', 'Sync not configured. Fill in all fields and enable sync.');
    }
  } catch (err) {
    showStatus(statusEl, 'error', `Sync failed: ${err.message}`);
  } finally {
    if (btn) {
      btn.disabled = !isSyncEnabled();
      btn.innerHTML = '&#9729; Sync Now';
    }
  }
}

function handleReset(refreshApp) {
  const overlay = document.createElement('div');
  overlay.className = 'dialog-overlay';
  overlay.innerHTML = `
    <div class="dialog-box">
      <div class="dialog-title">Reset All Progress?</div>
      <div class="dialog-message">
        This will erase all progress in Filipino, Math, and Fractions apps.
        Stars, streaks, and completed lessons will be lost. This cannot be undone.
      </div>
      <div class="dialog-actions">
        <button class="dialog-btn cancel" id="dialog-cancel">Cancel</button>
        <button class="dialog-btn confirm-danger" id="dialog-confirm">Reset All</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const cancelBtn = document.getElementById('dialog-cancel');
  const confirmBtn = document.getElementById('dialog-confirm');

  function close() {
    if (overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  cancelBtn.addEventListener('click', close);

  confirmBtn.addEventListener('click', () => {
    resetAllProgress();
    close();
    refreshApp();
  });
}

function showStatus(el, type, message) {
  if (!el) return;
  el.className = `share-status ${type}`;
  el.textContent = message;
  el.style.display = 'block';
  setTimeout(() => {
    el.style.display = 'none';
  }, 3000);
}

function formatLastSync(isoString) {
  try {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    return date.toLocaleDateString();
  } catch {
    return isoString;
  }
}

function escapeAttr(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
