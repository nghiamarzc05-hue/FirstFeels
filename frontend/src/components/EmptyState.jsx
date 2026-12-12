export function EmptyState({ icon = "🌱", title, hint, action }) {
  return (
    <div className="empty-card">
      <span className="empty-ill" aria-hidden="true">
        {icon}
      </span>
      <strong>{title}</strong>
      {hint ? <span className="empty-hint">{hint}</span> : null}
      {action}
    </div>
  );
}
