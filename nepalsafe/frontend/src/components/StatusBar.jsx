export default function StatusBar({ stats }) {
  if (!stats) return null;
  return (
    <div className="status-bar">
      {stats.critical > 0 && (
        <div className="status-chip critical"><div className="status-chip-dot" />{stats.critical} CRITICAL</div>
      )}
      {stats.high > 0 && (
        <div className="status-chip high"><div className="status-chip-dot" />{stats.high} HIGH RISK</div>
      )}
      <div className="status-chip moderate"><div className="status-chip-dot" />{stats.moderate} MODERATE</div>
      <div className="status-chip low"><div className="status-chip-dot" />{stats.low} SAFE</div>
    </div>
  );
}