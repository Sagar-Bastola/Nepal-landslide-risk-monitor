import AlertPanel from "./AlertPanel";
import DistrictList from "./DistrictList";
import DistrictDetail from "./DistrictDetail";

const TABS = [
  { id: 'alerts',    label: '⚠ ALERTS'   },
  { id: 'districts', label: '⊞ DISTRICTS' },
];

export default function Sidebar({ districtRisk, alerts, stats, selectedDistrict, activePanel, onPanelChange, onDistrictSelect, onAlertClick }) {
  return (
    <div className="sidebar">
      <div className="sidebar-tabs">
        {TABS.map(tab => (
          <button key={tab.id} className={`sidebar-tab ${activePanel === tab.id ? 'active' : ''}`} onClick={() => onPanelChange(tab.id)}>
            {tab.label}
            {tab.id === 'alerts' && alerts.length > 0 && (
              <span style={{ background: 'var(--risk-critical)', color: 'white', borderRadius: '10px', padding: '1px 5px', fontSize: 9, fontFamily: 'var(--font-display)', marginLeft: 4 }}>
                {alerts.length}
              </span>
            )}
          </button>
        ))}
        {activePanel === 'details' && selectedDistrict && (
          <button className="sidebar-tab active" style={{ flex: 1.5 }}>📍 DETAIL</button>
        )}
      </div>
      <div className="sidebar-content">
        {activePanel === 'alerts' && <AlertPanel alerts={alerts} onAlertClick={onAlertClick} />}
        {activePanel === 'districts' && (
          <DistrictList districtRisk={districtRisk} selectedDistrict={selectedDistrict}
            onDistrictSelect={(d) => { onDistrictSelect(d); onPanelChange('details'); }} />
        )}
        {activePanel === 'details' && selectedDistrict && (
          <DistrictDetail district={selectedDistrict} onBack={() => onPanelChange('alerts')} />
        )}
        {activePanel === 'details' && !selectedDistrict && (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', fontSize: 12 }}>
            Click a district on the map or select from the Districts tab
          </div>
        )}
      </div>
    </div>
  );
}