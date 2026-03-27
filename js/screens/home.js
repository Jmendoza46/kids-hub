/**
 * Home screen - Main dashboard with 3 subject cards and overall stats.
 */

import { getAllProgress, getKidName } from '../state.js';
import { isSyncEnabled, syncAllSubjects } from '../sync.js';

function formatPercent(value) {
  return `${Math.round(value * 100)}%`;
}

function renderSubjectCard(config) {
  const { className, icon, name, subtitle, stars, progressText, progressValue, streak, url } = config;
  const pct = Math.min(Math.round(progressValue * 100), 100);

  return `
    <div class="subject-card ${className}">
      <div class="card-header">
        <div class="card-title-group">
          <div class="card-icon">${icon}</div>
          <div>
            <div class="card-name">${name}</div>
            <div class="card-subtitle">${subtitle}</div>
          </div>
        </div>
        <div class="card-stars">
          <span class="star-emoji">&#11088;</span>
          ${stars}
        </div>
      </div>
      <div class="progress-section">
        <div class="progress-label">
          <span>${progressText}</span>
          <span>${pct}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${pct}%"></div>
        </div>
      </div>
      <div class="card-stats">
        <div class="card-stat">
          <span class="card-stat-icon">&#128293;</span>
          <span class="card-stat-value">${streak}</span>
          <span>day streak</span>
        </div>
      </div>
      <a href="${url}" class="continue-btn" target="_blank" rel="noopener">
        Continue Learning &#8594;
      </a>
    </div>
  `;
}

export function renderHome() {
  const name = getKidName() || 'Learner';
  const data = getAllProgress();
  const syncEnabled = isSyncEnabled();

  // Fire-and-forget auto-sync when enabled
  if (syncEnabled) {
    syncAllSubjects(() => data).catch(() => {});
  }

  const greeting = getTimeGreeting();
  const syncIndicator = syncEnabled
    ? '<span class="sync-indicator synced" title="Sync enabled"></span>'
    : '<span class="sync-indicator not-synced" title="Sync not configured"></span>';

  const filipinoCard = renderSubjectCard({
    className: 'filipino',
    icon: '&#128218;',
    name: 'Matuto Tayo!',
    subtitle: 'Filipino Language',
    stars: data.filipino.stars,
    progressText: `${data.filipino.lessonsCompleted}/${data.filipino.totalLessons} lessons`,
    progressValue: data.filipino.totalLessons > 0
      ? data.filipino.lessonsCompleted / data.filipino.totalLessons
      : 0,
    streak: data.filipino.streak,
    url: 'https://jmendoza46.github.io/filipino-kids/',
  });

  const mathCard = renderSubjectCard({
    className: 'math',
    icon: '&#10005;',
    name: 'Multiply Master!',
    subtitle: 'Multiplication Tables',
    stars: data.math.stars,
    progressText: `${data.math.tablesMastered}/${data.math.totalTables} tables mastered`,
    progressValue: data.math.totalTables > 0
      ? data.math.tablesMastered / data.math.totalTables
      : 0,
    streak: data.math.streak,
    url: 'https://jmendoza46.github.io/multiply-kids/',
  });

  const fractionsCard = renderSubjectCard({
    className: 'fractions',
    icon: '&#128208;',
    name: 'Fraction Hero!',
    subtitle: 'Fractions & Parts',
    stars: data.fractions.stars,
    progressText: `${data.fractions.topicsMastered}/${data.fractions.totalTopics} topics`,
    progressValue: data.fractions.totalTopics > 0
      ? data.fractions.topicsMastered / data.fractions.totalTopics
      : 0,
    streak: data.fractions.streak,
    url: 'https://jmendoza46.github.io/fraction-kids/',
  });

  return `
    <div class="screen-enter">
      <div class="greeting">
        <div class="greeting-name">${greeting}, ${escapeHtml(name)}! ${syncIndicator}</div>
        <div class="greeting-sub">Ready to learn something new today?</div>
      </div>

      ${filipinoCard}
      ${mathCard}
      ${fractionsCard}

      <div class="overall-stats">
        <div class="stat-box">
          <div class="stat-box-value">${data.totalStars}</div>
          <div class="stat-box-label">Total Stars</div>
        </div>
        <div class="stat-box">
          <div class="stat-box-value">${data.bestStreak}</div>
          <div class="stat-box-label">Best Streak</div>
        </div>
        <div class="stat-box">
          <div class="stat-box-value">${data.subjectsActive}/3</div>
          <div class="stat-box-label">Active</div>
        </div>
      </div>
    </div>
  `;
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
