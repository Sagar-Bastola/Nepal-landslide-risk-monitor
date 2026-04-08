import { useState } from "react";
import { getRiskLevel } from "../data/nepalDistricts";

export default function DistrictList({ districtRisk, selectedDistrict, onDistrictSelect }) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("risk");

  const filtered = districtRisk
    .filter(d => d.name.toLowerCase().includes(search.toLowerCase()) || d.province.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'risk') return b.score - a.score;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'rainfall') return b.rainfall - a.rainfall;
      return 0;
    });

  return (
    <div className="district-list">
      <input className="district-search" placeholder="🔍  Search districts or provinces…" value={search} onChange={e => setSearch(e.target.value)} />
      <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
        {['risk', 'name', 'rainfall'].map(s => (
          <button key={s} onClick={() => setSortBy(s)} style={{ flex: 1, padding: '4px', background: sortBy === s ? 'var(--bg-panel-3)' : 'transparent', border: `1px solid ${sortBy === s ? 'var(--border-bright)' : 'var(--border)'}`, borderRadius: 'var(--radius-sm)', color: sortBy === s ? 'var(--accent-2)' : 'var(--text-muted)', fontSize: 9, fontFamily: 'var(--font-display)', cursor: 'pointer', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            {s === 'risk' ? '↓ RISK' : s === 'name' ? 'A–Z' : '↓ RAIN'}
          </button>
        ))}
      </div>
      {filtered.map(district => {
        const rl = getRiskLevel(district.score);
        const isSelected = selectedDistrict?.id === district.id;
        return (
          <div key={district.id} className={`district-item ${isSelected ? 'selected' : ''}`} onClick={() => onDistrictSelect(district)}>
            <div className="district-item-left">
              <div className="risk-dot" style={{ background: rl.color, boxShadow: district.score >= 0.80 ? `0 0 6px ${rl.color}` : 'none' }} />
              <div>
                <div className="district-item-name">{district.name}</div>
                <div className="district-item-province">{district.province}</div>
              </div>
            </div>
            <div className="district-item-right">
              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-display)', textAlign: 'right' }}>{district.rainfall}mm</div>
              <div className="risk-score-pill" style={{ background: rl.bgColor, color: rl.textColor, border: `1px solid ${rl.color}33` }}>
                {(district.score * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        );
      })}
      {filtered.length === 0 && <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>No districts match "{search}"</div>}
    </div>
  );
}