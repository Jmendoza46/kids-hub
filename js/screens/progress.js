/**
 * Progress screen - Detailed view with per-subject breakdown,
 * combined accuracy, and highlights.
 */

import { getAllProgress } from '../state.js';

function formatPercent(value) {
  return `${Math.round(value * 100)}%`;
}

function renderDetailCard(config) {
  const { icon, bgClass, name, stats } = config;
  const statsHtml = stats
    .map(
      (s) => `
      <div class="detail-stat">
        <div class="detail-stat-value">${s.value}</div>
        <div class="detail-stat-label">${s.label}</div>
      </div>
    `
    )
    .join('');

  return `
    <div class="progress-detail-card">
      <div class="detail-header">
        <div class="detail-icon ${bgClass}">${icon}</div>
        <div class="detail-name">${name}</div>
      </div>
      <div class="detail-stats-grid">
        ${statsHtml}
      </div>
    </div>
  `;
}

function determineStrongest(data) {
  const subjects = [
    { name: 'Filipino', accuracy: data.filipino.accuracy, hasData: data.filipino.hasData },
    { name: 'Math', accuracy: data.math.accuracy, hasData: data.math.hasData },
    { name: 'Fractions', accuracy: data.fractions.accuracy, hasData: data.fractions.hasData },
  ].filter((s) => s.hasData);

  if (subjects.length === 0) return { strongest: 'None yet', needsPractice: 'None yet' };

  subjects.sort((a, b) => b.accuracy - a.accuracy);
  return {
    strongest: subjects[0].name,
    needsPractice: subjects[subjects.length - 1].name,
  };
}

function renderAccuracyRing(accuracy) {
  const pct = Math.round(accuracy * 100);
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (pct / 100) * circumference;

  return `
    <div class="combined-accuracy">
      <div class="accuracy-ring">
        <svg viewBox="0 0 100 100">
          <circle class="accuracy-ring-bg" cx="50" cy="50" r="42" />
          <circle
            class="accuracy-ring-fill"
            cx="50" cy="50" r="42"
            stroke-dasharray="${circumference}"
            stroke-dashoffset="${offset}"
          />
        </svg>
        <div class="accuracy-ring-text">${pct}%</div>
      </div>
      <div class="accuracy-label">Combined Accuracy</div>
    </div>
  `;
}

export function renderProgress() {
  const data = getAllProgress();

  const noData = !data.filipino.hasData && !data.math.hasData && !data.fractions.hasData;
  if (noData) {
    return `
      <div class="screen-enter">
        <div class="progress-screen-title">Your Progress</div>
        <div class="empty-state">
          <div class="empty-state-emoji">&#128640;</div>
          <div class="empty-state-text">
            No progress yet! Start any learning app<br>to see your stats here.
          </div>
        </div>
      </div>
    `;
  }

  const { strongest, needsPractice } = determineStrongest(data);

  // Combined accuracy (weighted by number of data points)
  const accuracies = [];
  if (data.filipino.hasData) accuracies.push(data.filipino.accuracy);
  if (data.math.hasData) accuracies.push(data.math.accuracy);
  if (data.fractions.hasData) accuracies.push(data.fractions.accuracy);
  const combinedAccuracy =
    accuracies.length > 0 ? accuracies.reduce((a, b) => a + b, 0) / accuracies.length : 0;

  const filipinoDetail = renderDetailCard({
    icon: '&#128218;',
    bgClass: 'filipino-bg',
    name: 'Matuto Tayo! (Filipino)',
    stats: [
      {
        value: `${data.filipino.lessonsCompleted}/${data.filipino.totalLessons}`,
        label: 'Lessons Done',
      },
      { value: `&#11088; ${data.filipino.stars}`, label: 'Stars Earned' },
      { value: formatPercent(data.filipino.accuracy), label: 'Accuracy' },
      { value: `${data.filipino.wordsLearned}`, label: 'Words Learned' },
    ],
  });

  const mathDetail = renderDetailCard({
    icon: '&#10005;',
    bgClass: 'math-bg',
    name: 'Multiply Master! (Math)',
    stats: [
      {
        value: `${data.math.tablesMastered}/${data.math.totalTables}`,
        label: 'Tables Mastered',
      },
      { value: `&#11088; ${data.math.stars}`, label: 'Stars Earned' },
      { value: formatPercent(data.math.accuracy), label: 'Accuracy' },
      { value: `&#128293; ${data.math.bestStreak}`, label: 'Best Streak' },
    ],
  });

  const fractionsDetail = renderDetailCard({
    icon: '&#128208;',
    bgClass: 'fractions-bg',
    name: 'Fraction Hero! (Fractions)',
    stats: [
      {
        value: `${data.fractions.topicsMastered}/${data.fractions.totalTopics}`,
        label: 'Topics Mastered',
      },
      { value: `&#11088; ${data.fractions.stars}`, label: 'Stars Earned' },
      { value: formatPercent(data.fractions.accuracy), label: 'Accuracy' },
      { value: `${data.fractions.conceptsLearned}`, label: 'Concepts' },
    ],
  });

  return `
    <div class="screen-enter">
      <div class="progress-screen-title">Your Progress</div>

      <div class="highlights">
        <div class="highlight-card">
          <div class="highlight-emoji">&#128170;</div>
          <div class="highlight-label">Strongest</div>
          <div class="highlight-value">${strongest}</div>
        </div>
        <div class="highlight-card">
          <div class="highlight-emoji">&#127793;</div>
          <div class="highlight-label">Needs Practice</div>
          <div class="highlight-value">${needsPractice}</div>
        </div>
      </div>

      ${renderAccuracyRing(combinedAccuracy)}

      ${filipinoDetail}
      ${mathDetail}
      ${fractionsDetail}
    </div>
  `;
}
