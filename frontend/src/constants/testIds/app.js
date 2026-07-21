// Test IDs for the core App 1 features: dashboard, provas, correcao, feed.

export const NAV = {
  brand: "nav-brand",
  dashboardLink: "nav-dashboard-link",
  provasLink: "nav-provas-link",
  feedLink: "nav-feed-link",
  correcaoLink: "nav-correcao-link",
  logoutButton: "nav-logout-button",
  userBadge: "nav-user-badge",
};

export const DASHBOARD = {
  root: "participant-dashboard",
  statTotalAnswered: "stat-total-answered",
  statAccuracy: "stat-accuracy",
  statStreak: "stat-streak",
  statAvgTime: "stat-avg-time",
  recentEventsList: "recent-events-list",
  disciplineBreakdown: "discipline-breakdown",
};

export const PROVAS = {
  root: "provas-anteriores",
  groupList: "provas-group-list",
  groupCard: "prova-group-card",
  openProvaButton: "open-prova-button",
  detailRoot: "prova-detail",
  itemCard: "prova-item-card",
  answerButton: "prova-answer-button",
  submitAnswer: "prova-submit-answer",
  syncBadge: "prova-sync-badge",
  emptyState: "provas-empty-state",
};

export const FEED = {
  root: "feed-infinito",
  itemCard: "feed-item-card",
  loadingSentinel: "feed-loading-sentinel",
  emptyState: "feed-empty-state",
};

export const CORRECAO = {
  root: "correcao-gabarito",
  provaSelect: "correcao-prova-select",
  photoInput: "correcao-photo-input",
  photoPreview: "correcao-photo-preview",
  manualToggle: "correcao-manual-toggle",
  alternativeCell: (n, letter) => `correcao-cell-${n}-${letter}`,
  submitButton: "correcao-submit-button",
  resultSummary: "correcao-result-summary",
  scoreBadge: "correcao-score-badge",
};

export const LANDING = {
  hero: "landing-hero",
  getStartedButton: "landing-get-started-button",
};
