import { NEPAL_DISTRICTS, getRiskLevel } from '../data/nepalDistricts';

export function simulateNASARainfallData() {
  const now = new Date();
  const isMonsoon = now.getMonth() >= 5 && now.getMonth() <= 8;
  return NEPAL_DISTRICTS.reduce((acc, district) => {
    const elevationFactor = Math.min(district.elevation / 3000, 1.2);
    const baseMonsoon = isMonsoon ? 35 : 8;
    const noise = (Math.random() - 0.3) * 20;
    const rainfall = Math.max(0, baseMonsoon * elevationFactor + noise);
    acc[district.id] = {
      current: parseFloat(rainfall.toFixed(1)),
      yesterday: parseFloat((rainfall * (0.7 + Math.random() * 0.6)).toFixed(1)),
      sevenDayTotal: parseFloat((rainfall * 5.5 * (0.8 + Math.random() * 0.4)).toFixed(1)),
      hourly: generateHourlyRainfall(rainfall, 24),
    };
    return acc;
  }, {});
}

function generateHourlyRainfall(dailyAvg, hours) {
  return Array.from({ length: hours }, (_, i) => {
    const hour = new Date();
    hour.setHours(hour.getHours() - (hours - 1 - i));
    return {
      time: hour.toISOString(),
      label: hour.getHours().toString().padStart(2, '0') + ':00',
      value: parseFloat((dailyAvg / 24 * (0.2 + Math.random() * 1.8)).toFixed(2)),
    };
  });
}

export function calculateRiskScore(district, rainfallData) {
  const rainfall = rainfallData[district.id];
  if (!rainfall) return district.baseRisk;
  const rainfallScore = Math.min(rainfall.sevenDayTotal / (80 * 7), 1.0);
  const slopeScore = Math.min(district.slope / 60, 1.0);
  const elevNorm = district.elevation / 4000;
  const elevScore = elevNorm < 0.1 ? elevNorm * 2
    : elevNorm < 0.4 ? 0.2 + (elevNorm - 0.1) * 2.67
    : elevNorm < 0.85 ? 0.9 - (elevNorm - 0.4) * 0.4
    : 0.72 - (elevNorm - 0.85) * 1.5;
  const histScore = Math.min(district.historicalEvents / 35, 1.0);
  const raw = 0.35 * rainfallScore + 0.30 * slopeScore + 0.20 * Math.max(0, elevScore) + 0.15 * histScore;
  return parseFloat((0.4 * raw + 0.6 * district.baseRisk).toFixed(3));
}

export function buildDistrictRiskMap(rainfallData) {
  return NEPAL_DISTRICTS.map(district => {
    const score = calculateRiskScore(district, rainfallData);
    const riskLevel = getRiskLevel(score);
    const rainfall = rainfallData[district.id];
    return {
      ...district, score, riskLevel,
      rainfall: rainfall?.current ?? 0,
      sevenDayRainfall: rainfall?.sevenDayTotal ?? 0,
      hourlyRainfall: rainfall?.hourly ?? [],
      lastUpdated: new Date().toISOString(),
    };
  });
}

export function getTopRiskyDistricts(districtRisk, n = 10) {
  return [...districtRisk].sort((a, b) => b.score - a.score).slice(0, n);
}

export function generateAlerts(districtRisk) {
  const alerts = [];
  districtRisk.filter(d => d.score >= 0.80).forEach(d => {
    alerts.push({
      id: `alert-${d.id}-critical`, districtId: d.id, districtName: d.name,
      province: d.province, type: 'CRITICAL',
      message: `Critical landslide risk in ${d.name}. Immediate evacuation advised for high-slope areas.`,
      rainfall: d.rainfall, score: d.score,
      timestamp: new Date(Date.now() - Math.random() * 3600000).toISOString(),
      smsSent: Math.random() > 0.3,
    });
  });
  districtRisk.filter(d => d.score >= 0.60 && d.score < 0.80).slice(0, 5).forEach(d => {
    alerts.push({
      id: `alert-${d.id}-high`, districtId: d.id, districtName: d.name,
      province: d.province, type: 'HIGH',
      message: `High landslide risk in ${d.name}. Residents in vulnerable zones should prepare for evacuation.`,
      rainfall: d.rainfall, score: d.score,
      timestamp: new Date(Date.now() - Math.random() * 7200000).toISOString(),
      smsSent: Math.random() > 0.5,
    });
  });
  return alerts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export function formatTimeAgo(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function getNationalStats(districtRisk) {
  const total = districtRisk.length;
  return {
    critical: districtRisk.filter(d => d.score >= 0.80).length,
    high:     districtRisk.filter(d => d.score >= 0.60 && d.score < 0.80).length,
    moderate: districtRisk.filter(d => d.score >= 0.40 && d.score < 0.60).length,
    low:      districtRisk.filter(d => d.score < 0.40).length,
    total,
    avgScore: parseFloat((districtRisk.reduce((s, d) => s + d.score, 0) / total).toFixed(3)),
    totalRainfall: parseFloat((districtRisk.reduce((s, d) => s + d.rainfall, 0) / total).toFixed(1)),
    alertCount: districtRisk.filter(d => d.score >= 0.60).length,
  };
}