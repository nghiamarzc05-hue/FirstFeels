export const PRIORITY_WEIGHTS = { impact: 0.5, urgency: 0.3, fit: 0.2 };

export const isScoreValue = (value) =>
  Number.isInteger(value) && value >= 1 && value <= 5;

export const scoreTask = ({ impact, urgency, fit } = {}) => {
  if (!isScoreValue(impact) || !isScoreValue(urgency) || !isScoreValue(fit)) {
    return null;
  }
  const raw = impact * PRIORITY_WEIGHTS.impact + urgency * PRIORITY_WEIGHTS.urgency + fit * PRIORITY_WEIGHTS.fit;
  return Math.round(raw * 10) / 10;
};

const scoreOf = (task) => (typeof task.score === "number" ? task.score : -1);

export const compareTasksByPriority = (a, b) => {
  const scoreA = scoreOf(a);
  const scoreB = scoreOf(b);
  if (scoreA !== scoreB) return scoreB - scoreA;
  const overdueA = Boolean(a.overdue);
  const overdueB = Boolean(b.overdue);
  if (overdueA !== overdueB) return overdueA ? -1 : 1;
  if (Boolean(a.dueAt) !== Boolean(b.dueAt)) return a.dueAt ? -1 : 1;
  if (a.dueAt && b.dueAt && a.dueAt !== b.dueAt) return a.dueAt.localeCompare(b.dueAt);
  return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
};
