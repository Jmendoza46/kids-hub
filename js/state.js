/**
 * State management for the Kids Hub.
 * Reads hub's own state and companion apps' localStorage data.
 */

const HUB_STATE_KEY = 'my-learning-hub-state';
const FILIPINO_KEY = 'matuto-tayo-state';
const MATH_KEY = 'multiply-master-state';
const FRACTIONS_KEY = 'fraction-hero-state';

const TOTAL_FILIPINO_LESSONS = 42;
const TOTAL_MATH_TABLES = 10;
const TOTAL_FRACTION_TOPICS = 12;

// ===== Hub State =====

function loadHubState() {
  try {
    const raw = localStorage.getItem(HUB_STATE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Failed to load hub state:', e);
  }
  return { name: '' };
}

function saveHubState(state) {
  try {
    localStorage.setItem(HUB_STATE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save hub state:', e);
  }
}

function getKidName() {
  return loadHubState().name || '';
}

function setKidName(name) {
  const state = loadHubState();
  const updated = { ...state, name: name.trim() };
  saveHubState(updated);
  return updated;
}

// ===== Safe JSON Parser =====

function safeParseJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error(`Failed to parse ${key}:`, e);
  }
  return null;
}

// ===== Filipino App Reader =====

function readFilipinoState() {
  const data = safeParseJSON(FILIPINO_KEY);
  if (!data) {
    return {
      stars: 0,
      streak: 0,
      bestStreak: 0,
      lessonsCompleted: 0,
      totalLessons: TOTAL_FILIPINO_LESSONS,
      accuracy: 0,
      wordsLearned: 0,
      hasData: false,
    };
  }

  const stars = typeof data.stars === 'number' ? data.stars : 0;
  const streak = data.streak && typeof data.streak.current === 'number' ? data.streak.current : 0;
  const bestStreak = data.streak && typeof data.streak.best === 'number' ? data.streak.best : 0;

  const progress = data.progress || {};
  const completedLessons = Object.values(progress).filter(
    (lesson) => lesson && lesson.completed === true
  );
  const lessonsCompleted = completedLessons.length;

  let accuracy = 0;
  if (completedLessons.length > 0) {
    const totalAccuracy = completedLessons.reduce(
      (sum, lesson) => sum + (typeof lesson.accuracy === 'number' ? lesson.accuracy : 0),
      0
    );
    accuracy = totalAccuracy / completedLessons.length;
  }

  const wordsLearned = Array.isArray(data.learnedWords) ? data.learnedWords.length : 0;

  return {
    stars,
    streak,
    bestStreak,
    lessonsCompleted,
    totalLessons: TOTAL_FILIPINO_LESSONS,
    accuracy,
    wordsLearned,
    hasData: true,
  };
}

// ===== Math App Reader =====

function readMathState() {
  const data = safeParseJSON(MATH_KEY);
  if (!data) {
    return {
      stars: 0,
      streak: 0,
      bestStreak: 0,
      tablesMastered: 0,
      totalTables: TOTAL_MATH_TABLES,
      accuracy: 0,
      hasData: false,
    };
  }

  const stars = typeof data.stars === 'number' ? data.stars : 0;
  const streak = data.streak && typeof data.streak.current === 'number' ? data.streak.current : 0;
  const bestStreak = data.streak && typeof data.streak.best === 'number' ? data.streak.best : 0;

  const tableProgress = data.tableProgress || {};
  const tablesMastered = Object.values(tableProgress).filter(
    (table) => table && table.mastered === true
  ).length;

  const factProgress = data.factProgress || {};
  const facts = Object.values(factProgress);
  let accuracy = 0;
  if (facts.length > 0) {
    const totalAttempts = facts.reduce(
      (sum, fact) => sum + (typeof fact.attempts === 'number' ? fact.attempts : 0),
      0
    );
    const totalCorrect = facts.reduce(
      (sum, fact) => sum + (typeof fact.correct === 'number' ? fact.correct : 0),
      0
    );
    accuracy = totalAttempts > 0 ? totalCorrect / totalAttempts : 0;
  }

  return {
    stars,
    streak,
    bestStreak,
    tablesMastered,
    totalTables: TOTAL_MATH_TABLES,
    accuracy,
    hasData: true,
  };
}

// ===== Fractions App Reader =====

function readFractionsState() {
  const data = safeParseJSON(FRACTIONS_KEY);
  if (!data) {
    return {
      stars: 0,
      streak: 0,
      bestStreak: 0,
      topicsMastered: 0,
      totalTopics: TOTAL_FRACTION_TOPICS,
      accuracy: 0,
      conceptsLearned: 0,
      hasData: false,
    };
  }

  const stars = typeof data.stars === 'number' ? data.stars : 0;
  const streak = data.streak && typeof data.streak.current === 'number' ? data.streak.current : 0;
  const bestStreak = data.streak && typeof data.streak.best === 'number' ? data.streak.best : 0;

  const topicProgress = data.topicProgress || {};
  const topics = Object.values(topicProgress);

  const topicsMastered = topics.filter((topic) => {
    if (!topic || typeof topic.completed !== 'number' || topic.completed === 0) return false;
    const total = typeof topic.total === 'number' ? topic.total : 0;
    const correct = typeof topic.correct === 'number' ? topic.correct : 0;
    return total > 0 && correct / total >= 0.8;
  }).length;

  let accuracy = 0;
  if (topics.length > 0) {
    const totalAll = topics.reduce(
      (sum, t) => sum + (typeof t.total === 'number' ? t.total : 0),
      0
    );
    const correctAll = topics.reduce(
      (sum, t) => sum + (typeof t.correct === 'number' ? t.correct : 0),
      0
    );
    accuracy = totalAll > 0 ? correctAll / totalAll : 0;
  }

  const conceptsLearned = Array.isArray(data.learnedConcepts) ? data.learnedConcepts.length : 0;

  return {
    stars,
    streak,
    bestStreak,
    topicsMastered,
    totalTopics: TOTAL_FRACTION_TOPICS,
    accuracy,
    conceptsLearned,
    hasData: true,
  };
}

// ===== Aggregated Data =====

function getAllProgress() {
  const filipino = readFilipinoState();
  const math = readMathState();
  const fractions = readFractionsState();

  const totalStars = filipino.stars + math.stars + fractions.stars;
  const bestStreak = Math.max(filipino.bestStreak, math.bestStreak, fractions.bestStreak);
  const subjectsActive = [filipino.hasData, math.hasData, fractions.hasData].filter(Boolean).length;

  return {
    filipino,
    math,
    fractions,
    totalStars,
    bestStreak,
    subjectsActive,
  };
}

// ===== Share Payload =====

function buildSharePayload() {
  const name = getKidName() || 'Learner';
  const filipino = readFilipinoState();
  const math = readMathState();
  const fractions = readFractionsState();

  const payload = {
    name,
    date: new Date().toISOString().split('T')[0],
    filipino: {
      stars: filipino.stars,
      streak: filipino.streak,
      lessonsCompleted: filipino.lessonsCompleted,
      totalLessons: filipino.totalLessons,
      accuracy: Math.round(filipino.accuracy * 100) / 100,
      wordsLearned: filipino.wordsLearned,
    },
    math: {
      stars: math.stars,
      streak: math.streak,
      tablesMastered: math.tablesMastered,
      totalTables: math.totalTables,
      accuracy: Math.round(math.accuracy * 100) / 100,
    },
    fractions: {
      stars: fractions.stars,
      streak: fractions.streak,
      topicsMastered: fractions.topicsMastered,
      totalTopics: fractions.totalTopics,
      accuracy: Math.round(fractions.accuracy * 100) / 100,
    },
  };

  return payload;
}

function buildShareUrl() {
  const payload = buildSharePayload();
  const encoded = btoa(JSON.stringify(payload));
  return `https://jmendoza46.github.io/parent-dashboard/#/import/${encoded}`;
}

// ===== Reset =====

function resetAllProgress() {
  localStorage.removeItem(FILIPINO_KEY);
  localStorage.removeItem(MATH_KEY);
  localStorage.removeItem(FRACTIONS_KEY);
}

export {
  getKidName,
  setKidName,
  loadHubState,
  readFilipinoState,
  readMathState,
  readFractionsState,
  getAllProgress,
  buildSharePayload,
  buildShareUrl,
  resetAllProgress,
  TOTAL_FILIPINO_LESSONS,
  TOTAL_MATH_TABLES,
  TOTAL_FRACTION_TOPICS,
};
