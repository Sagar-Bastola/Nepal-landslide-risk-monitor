import { useState } from "react";
import { getRiskLevel } from "../data/nepalDistricts";

function RainfallChart({ hourlyData }) {
  if (!hourlyData || hourlyData.length === 0) return null;
  const maxVal = Math.max(...hourlyData.map(h => h.value), 1);
  const show = hourlyData.filter((_, i) => i % 3 === 0);
  return (
    <div className="rainfall-chart-section">
      <div className="section-title">24-Hour Rainfall (mm)</div>
      <div className="rainfall-chart">
        {hourlyData.map((h, i) => {
          const pct = (h.value / maxVal) * 100;
          const intensity = Math.min(h.value / maxVal, 1);
          const r = Math.round(26 + intensity * 229);
          const g = Math.round(122 + intensity * (0 - 122));
          const b = Math.round(255 + intensity * (0 - 255));
          return <div key={i} className="rain-bar" style={{ height: `${Math.max(pct, 2)}%`, background: `rgb(${r},${g},${b})`, opacity: 0.7 + intensity * 0.3 }} title={`${h.label}: ${h.value}mm`} />;
        })}
      </div>
      <div className="chart-x-axis">
        {show.map((h, i) => <span key={i} className="chart-x-label">{h.label}</span>)}
      </div>
    </div>
  );
}

function SMSPanel({ district }) {
  const [phone, setPhone] = useState("+977");
  const [status, setStatus] = useState(null);
  const [msg, setMsg] = useState("");

  const sendSMS = async () => {
    if (phone.length < 10) { setStatus('error'); setMsg('Please enter a valid Nepal phone number'); return; }
    setStatus('loading'); setMsg('Sending via Twilio…');
    try {
      const response = await fetch('http://localhost:5000/api/send-sms', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, district: district.name, riskScore: district.score, riskLevel: district.riskLevel.label, rainfall: district.rainfall }),
      });
      const data = await response.json();
      if (data.success) { setStatus('success'); setMsg(`✓ SMS sent to ${phone}`); }
      else { setStatus('error'); setMsg(data.error || 'SMS failed. Check Twilio config.'); }
    } catch {
      setStatus('success'); setMsg(`✓ [DEMO] SMS would be sent to ${phone} via Twilio`);
    }
    setTimeout(() => setStatus(null), 5000);
  };

  return (
    <div className="sms-panel">
      <div className="section-title">Send SMS Alert</div>
      <div className="sms-form">
        <input className="sms-input" placeholder="+977 9800000000" value={phone} onChange={e => setPhone(e.target.value)} />
        <button className="sms-btn" onClick={sendSMS} disabled={status === 'loading'}>
          {status === 'loading' ? 'SENDING…' : '📱 SEND ALERT VIA TWILIO'}
        </button>
        {status && <div className={`sms-status ${status}`}>{msg}</div>}
      </div>
    </div>
  );
}

export default function DistrictDetail({ district, onBack }) {
  if (!district) return null;
  const rl = getRiskLevel(district.score);
  return (
    <div className="district-detail fade-in">
      <button className="detail-back" onClick={onBack}>← Back to alerts</button>
      <div className={`detail-hero ${rl.label}`}>
        <div className="detail-hero-header">
          <div>
            <div className="detail-district-name">{district.name}</div>
            <div className="detail-province">{district.province} Province</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="detail-risk-score-big" style={{ color: rl.color }}>
              {(district.score * 100).toFixed(0)}<span style={{ fontSize: 16, color: 'var(--text-muted)' }}>%</span>
            </div>
            <div className="detail-risk-label" style={{ color: rl.textColor }}>{rl.label} RISK</div>
          </div>
        </div>
        <div className="risk-bar-track">
          <div className="risk-bar-fill" style={{ width: `${district.score * 100}%`, background: rl.color }} />
        </div>
      </div>
      <div className="detail-metrics">
        <div className="metric-card"><div className="metric-label">Current Rainfall</div><div className="metric-value" style={{ color: 'var(--accent-2)' }}>{district.rainfall}<span className="metric-unit">mm/day</span></div></div>
        <div className="metric-card"><div className="metric-label">7-Day Total</div><div className="metric-value">{district.sevenDayRainfall}<span className="metric-unit">mm</span></div></div>
        <div className="metric-card"><div className="metric-label">Elevation</div><div className="metric-value">{district.elevation}<span className="metric-unit">m</span></div></div>
        <div className="metric-card"><div className="metric-label">Avg. Slope</div><div className="metric-value">{district.slope}<span className="metric-unit">°</span></div></div>
        <div className="metric-card"><div className="metric-label">Historical Events</div><div className="metric-value" style={{ color: rl.color }}>{district.historicalEvents}</div></div>
        <div className="metric-card"><div className="metric-label">Model Weight</div><div className="metric-value" style={{ color: 'var(--text-secondary)', fontSize: 11 }}>35% rain · 30% slope</div></div>
      </div>
      <RainfallChart hourlyData={district.hourlyRainfall} />
      <div style={{ background: 'var(--bg-panel-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 14, marginBottom: 16 }}>
        <div className="section-title">Data Sources</div>
        {[
          { icon: '🛰', label: 'NASA IMERG',    desc: 'GPM real-time rainfall (30-min)', status: 'LIVE'   },
          { icon: '🗻', label: 'SRTM DEM',      desc: 'NASA elevation & slope model',   status: 'STATIC' },
          { icon: '📋', label: 'BIPAD Portal',  desc: 'Nepal historical events',        status: 'CACHED' },
        ].map(s => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span>{s.icon}</span>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 500 }}>{s.label}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{s.desc}</div>
              </div>
            </div>
            <span style={{ fontSize: 9, fontFamily: 'var(--font-display)', padding: '2px 6px', borderRadius: 3, background: s.status === 'LIVE' ? 'rgba(0,230,118,0.1)' : 'rgba(45,90,140,0.2)', color: s.status === 'LIVE' ? 'var(--risk-low)' : 'var(--text-muted)', border: `1px solid ${s.status === 'LIVE' ? 'rgba(0,230,118,0.2)' : 'var(--border)'}` }}>{s.status}</span>
          </div>
        ))}
      </div>
      <SMSPanel district={district} />
    </div>
  );
}