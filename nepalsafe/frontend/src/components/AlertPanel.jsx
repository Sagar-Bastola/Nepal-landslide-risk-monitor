import { formatTimeAgo } from "../utils/riskCalculation";

export default function AlertPanel({ alerts, onAlertClick }) {
  if (!alerts.length) {
    return (
      <div style={{ padding: 32, textAlign: 'center' }}>
        <div style={{ fontSize: 28, marginBottom: 12 }}>✅</div>
        <div style={{ color: 'var(--risk-low)', fontFamily: 'var(--font-display)', fontSize: 12, letterSpacing: '0.08em' }}>NO ACTIVE ALERTS</div>
        <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 6 }}>All districts within acceptable risk thresholds</div>
      </div>
    );
  }
  const critical = alerts.filter(a => a.type === 'CRITICAL');
  return (
    <div className="alert-list">
      {critical.length > 0 && (
        <div style={{ padding: '8px 10px', background: 'rgba(255,23,68,0.06)', border: '1px solid rgba(255,23,68,0.15)', borderRadius: 'var(--radius-sm)', fontSize: 10, fontFamily: 'var(--font-display)', color: '#ff6b8a', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ animation: 'blink 1.5s ease-in-out infinite', fontSize: 12 }}>⚠</span>
          {critical.length} CRITICAL ZONE{critical.length > 1 ? 'S' : ''} — IMMEDIATE ACTION REQUIRED
        </div>
      )}
      {alerts.map(alert => (
        <div key={alert.id} className={`alert-item ${alert.type} fade-in`} onClick={() => onAlertClick(alert)}>
          <div className="alert-header">
            <span className={`alert-badge ${alert.type}`}>{alert.type}</span>
            <span className="alert-time">{formatTimeAgo(alert.timestamp)}</span>
          </div>
          <div className="alert-district">{alert.districtName}</div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-display)', marginBottom: 4 }}>{alert.province} Province</div>
          <div className="alert-message">{alert.message}</div>
          <div className="alert-meta">
            <span className="alert-meta-item">🌧 {alert.rainfall} mm/day</span>
            <span className="alert-meta-item">📊 Risk: {(alert.score * 100).toFixed(0)}%</span>
            <span className={`sms-badge ${alert.smsSent ? 'sent' : 'pending'}`}>
              {alert.smsSent ? '✓ SMS SENT' : '⏳ SMS PENDING'}
            </span>
          </div>
        </div>
      ))}
      <div style={{ padding: '10px', textAlign: 'center', fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-display)', borderTop: '1px solid var(--border)', marginTop: 4, letterSpacing: '0.06em' }}>
        {alerts.length} ACTIVE ALERTS · AUTO-REFRESH 30s
      </div>
    </div>
  );
}