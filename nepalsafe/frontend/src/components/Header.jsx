export default function Header({ stats, lastUpdated, onRefresh, sidebarOpen, onToggleSidebar }) {
  const formatTime = (d) => d ? d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '--:--:--';
  return (
    <header className="header">
      <div className="header-logo">
        <div className="header-logo-icon">🏔</div>
        <div>
          <div className="header-logo-text">NEPALSAFE</div>
          <div className="header-logo-sub">Landslide Risk Monitor</div>
        </div>
      </div>
      <div className="header-divider" />
      {stats && (
        <div className="header-stats">
          <div className="header-stat">
            <span className="header-stat-label">CRITICAL</span>
            <span className="header-stat-value critical">{stats.critical}</span>
          </div>
          <div className="header-stat">
            <span className="header-stat-label">HIGH RISK</span>
            <span className="header-stat-value high">{stats.high}</span>
          </div>
          <div className="header-stat">
            <span className="header-stat-label">MODERATE</span>
            <span className="header-stat-value moderate">{stats.moderate}</span>
          </div>
          <div className="header-stat">
            <span className="header-stat-label">SAFE ZONES</span>
            <span className="header-stat-value safe">{stats.low}</span>
          </div>
          <div className="header-stat">
            <span className="header-stat-label">AVG RAINFALL</span>
            <span className="header-stat-value" style={{ color: 'var(--accent-2)' }}>
              {stats.totalRainfall}<span style={{ fontSize: 11, color: 'var(--text-muted)' }}>mm</span>
            </span>
          </div>
        </div>
      )}
      <div className="header-actions">
        <div className="live-badge"><span className="live-dot" />LIVE</div>
        <span className="header-update-time">{formatTime(lastUpdated)}</span>
        <button className="btn-icon" onClick={onRefresh} title="Refresh data">↻</button>
        <button className="btn-icon" onClick={onToggleSidebar} title="Toggle sidebar">
          {sidebarOpen ? '▶' : '◀'}
        </button>
      </div>
    </header>
  );
}