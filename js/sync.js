/**
 * Supabase sync module for kids learning apps.
 * Syncs progress data to a Supabase backend via REST API.
 * localStorage remains the source of truth — sync is best-effort.
 */

const SYNC_CONFIG_KEY = 'sync-config';
const LAST_SYNC_KEY = 'sync-last-synced';

// ===== Config Management =====

const DEFAULT_CONFIG = Object.freeze({
  familyCode: '',
  kidName: '',
  supabaseUrl: '',
  supabaseKey: '',
  enabled: false,
});

export function getSyncConfig() {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch (err) {
    console.warn('Failed to read sync config:', err.message);
    return { ...DEFAULT_CONFIG };
  }
}

export function setSyncConfig(config) {
  const current = getSyncConfig();
  const next = { ...current, ...config };
  try {
    localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('Failed to save sync config:', err.message);
  }
  return next;
}

export function isSyncEnabled() {
  const config = getSyncConfig();
  return !!(
    config.enabled &&
    config.familyCode &&
    config.kidName &&
    config.supabaseUrl &&
    config.supabaseKey
  );
}

// ===== Last Sync Tracking =====

export function getLastSyncTime() {
  try {
    return localStorage.getItem(LAST_SYNC_KEY) || '';
  } catch {
    return '';
  }
}

function setLastSyncTime(isoString) {
  try {
    localStorage.setItem(LAST_SYNC_KEY, isoString);
  } catch {
    // best-effort
  }
}

// ===== Supabase Helpers =====

function supabaseHeaders(key) {
  return {
    'apikey': key,
    'Authorization': `Bearer ${key}`,
    'Content-Type': 'application/json',
    'Prefer': 'resolution=merge-duplicates',
  };
}

function historyHeaders(key) {
  return {
    'apikey': key,
    'Authorization': `Bearer ${key}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=minimal',
  };
}

// ===== Sync a Single Subject =====

export async function syncProgress(subject, progressData) {
  const config = getSyncConfig();
  if (!isSyncEnabled()) return;

  if (!subject || typeof subject !== 'string') {
    console.warn('syncProgress: invalid subject');
    return;
  }

  const row = {
    family_code: config.familyCode,
    kid_name: config.kidName,
    subject,
    data: progressData.data || {},
    stars: progressData.stars || 0,
    streak: progressData.streak || 0,
    accuracy: Math.round((progressData.accuracy || 0) * 10000) / 10000,
    completion: Math.round((progressData.completion || 0) * 10000) / 10000,
    updated_at: new Date().toISOString(),
  };

  try {
    await fetch(`${config.supabaseUrl}/rest/v1/progress`, {
      method: 'POST',
      headers: supabaseHeaders(config.supabaseKey),
      body: JSON.stringify(row),
    });

    await fetch(`${config.supabaseUrl}/rest/v1/progress_history`, {
      method: 'POST',
      headers: historyHeaders(config.supabaseKey),
      body: JSON.stringify({
        family_code: config.familyCode,
        kid_name: config.kidName,
        subject,
        stars: row.stars,
        accuracy: row.accuracy,
        completion: row.completion,
      }),
    });
  } catch (err) {
    console.warn('Sync failed:', err.message);
  }
}

// ===== Family Code Generator =====

export function generateFamilyCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// ===== Sync All Subjects =====

export async function syncAllSubjects(getAllProgress) {
  if (!isSyncEnabled()) return false;

  const data = getAllProgress();
  const now = new Date().toISOString();

  try {
    const filipinoProgress = buildFilipinoPayload(data.filipino);
    const mathProgress = buildMathPayload(data.math);
    const fractionsProgress = buildFractionsPayload(data.fractions);

    await Promise.all([
      syncProgress('filipino', filipinoProgress),
      syncProgress('math', mathProgress),
      syncProgress('fractions', fractionsProgress),
    ]);

    setLastSyncTime(now);
    return true;
  } catch (err) {
    console.warn('syncAllSubjects failed:', err.message);
    return false;
  }
}

// ===== Payload Builders =====

function buildFilipinoPayload(filipino) {
  return {
    stars: filipino.stars || 0,
    streak: filipino.streak || 0,
    accuracy: filipino.accuracy || 0,
    completion: filipino.totalLessons > 0
      ? filipino.lessonsCompleted / filipino.totalLessons
      : 0,
    data: {
      lessonsCompleted: filipino.lessonsCompleted || 0,
      wordsLearned: filipino.wordsLearned || 0,
    },
  };
}

function buildMathPayload(math) {
  return {
    stars: math.stars || 0,
    streak: math.streak || 0,
    accuracy: math.accuracy || 0,
    completion: math.totalTables > 0
      ? math.tablesMastered / math.totalTables
      : 0,
    data: {
      tablesMastered: math.tablesMastered || 0,
    },
  };
}

function buildFractionsPayload(fractions) {
  return {
    stars: fractions.stars || 0,
    streak: fractions.streak || 0,
    accuracy: fractions.accuracy || 0,
    completion: fractions.totalTopics > 0
      ? fractions.topicsMastered / fractions.totalTopics
      : 0,
    data: {
      topicsMastered: fractions.topicsMastered || 0,
    },
  };
}
