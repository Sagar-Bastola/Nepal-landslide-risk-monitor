import { useState, useEffect, useCallback } from "react";
import MapView from "./components/MapView";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import StatusBar from "./components/StatusBar";
import {
  simulateNASARainfallData,
  buildDistrictRiskMap,
  generateAlerts,
  getNationalStats,
} from "./utils/riskCalculation";
import "./App.css";

const REFRESH_INTERVAL = 30000;

export default function App() {
  const [districtRisk, setDistrictRisk] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [activePanel, setActivePanel] = useState("alerts");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const refreshData = useCallback(() => {
    const rainfall = simulateNASARainfallData();
    const riskMap = buildDistrictRiskMap(rainfall);
    const newAlerts = generateAlerts(riskMap);
    const newStats = getNationalStats(riskMap);
    setDistrictRisk(riskMap);
    setAlerts(newAlerts);
    setStats(newStats);
    setLastUpdated(new Date());
    setIsLoading(false);
  }, []);

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [refreshData]);

  const handleDistrictSelect = (district) => {
    setSelectedDistrict(district);
    setActivePanel("details");
  };

  const handleAlertClick = (alert) => {
    const district = districtRisk.find((d) => d.id === alert.districtId);
    if (district) {
      setSelectedDistrict(district);
      setActivePanel("details");
    }
  };

  return (
    <div className="app">
      <Header
        stats={stats}
        lastUpdated={lastUpdated}
        onRefresh={refreshData}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
      />
      <div className="app-body">
        <main className="map-area">
          {!isLoading && (
            <MapView
              districtRisk={districtRisk}
              selectedDistrict={selectedDistrict}
              onDistrictSelect={handleDistrictSelect}
            />
          )}
          {isLoading && (
            <div className="map-loading">
              <div className="loading-spinner" />
              <p>Initializing satellite data feeds…</p>
            </div>
          )}
          <StatusBar stats={stats} alerts={alerts} />
        </main>
        {sidebarOpen && (
          <aside className="sidebar-area">
            <Sidebar
              districtRisk={districtRisk}
              alerts={alerts}
              stats={stats}
              selectedDistrict={selectedDistrict}
              activePanel={activePanel}
              onPanelChange={setActivePanel}
              onDistrictSelect={handleDistrictSelect}
              onAlertClick={handleAlertClick}
              onClose={() => setSidebarOpen(false)}
            />
          </aside>
        )}
      </div>
    </div>
  );
}