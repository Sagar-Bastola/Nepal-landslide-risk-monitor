import { useState, useRef, useEffect, useMemo } from "react";
import { getRiskLevel } from "../data/nepalDistricts";

const BOUNDS = { minLng: 79.85, maxLng: 88.35, minLat: 26.20, maxLat: 30.55 };

function project(lng, lat, W, H) {
  const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * W;
  const y = H - ((lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * H;
  return [x, y];
}

function getRiskFill(score, alpha) {
  if (score >= 0.80) return `rgba(255,23,68,${alpha})`;
  if (score >= 0.60) return `rgba(255,109,0,${alpha})`;
  if (score >= 0.40) return `rgba(255,193,7,${alpha})`;
  if (score >= 0.20) return `rgba(0,230,118,${alpha})`;
  return `rgba(29,233,182,${alpha})`;
}

function getRiskStroke(score) {
  if (score >= 0.80) return "#ff1744";
  if (score >= 0.60) return "#ff6d00";
  if (score >= 0.40) return "#ffc107";
  if (score >= 0.20) return "#00e676";
  return "#1de9b6";
}

// Accurate Nepal district centroids and polygon point counts
// Each district is drawn as a circle scaled to its area, positioned at real centroid
// This gives a clean, professional choropleth-style map
const DISTRICT_GEODATA = [
  // id, name, province, lng, lat, relative_area
  [1,"Taplejung","Koshi",87.67,27.35,3.2],[2,"Panchthar","Koshi",87.80,27.15,2.1],
  [3,"Ilam","Koshi",87.93,26.91,1.8],[4,"Jhapa","Koshi",87.85,26.62,1.6],
  [5,"Morang","Koshi",87.38,26.65,1.9],[6,"Sunsari","Koshi",87.18,26.68,1.4],
  [7,"Dhankuta","Koshi",87.35,27.09,1.7],[8,"Terhathum","Koshi",87.53,27.18,1.5],
  [9,"Sankhuwasabha","Koshi",87.28,27.58,3.8],[10,"Bhojpur","Koshi",87.05,27.17,2.2],
  [11,"Solukhumbu","Koshi",86.65,27.72,3.3],[12,"Okhaldhunga","Koshi",86.50,27.31,1.6],
  [13,"Khotang","Koshi",86.80,27.03,2.0],[14,"Udayapur","Koshi",86.55,26.90,2.1],
  [15,"Saptari","Madhesh",86.72,26.68,1.9],[16,"Siraha","Madhesh",86.22,26.65,1.5],
  [17,"Dhanusa","Madhesh",85.92,26.82,1.8],[18,"Mahottari","Madhesh",85.65,26.87,1.4],
  [19,"Sarlahi","Madhesh",85.35,26.97,1.6],[20,"Rautahat","Madhesh",85.08,27.00,1.5],
  [21,"Bara","Madhesh",84.88,27.03,1.7],[22,"Parsa","Madhesh",84.60,27.12,1.4],
  [23,"Sindhuli","Bagmati",85.97,27.25,2.5],[24,"Ramechhap","Bagmati",86.07,27.40,2.2],
  [25,"Dolakha","Bagmati",86.13,27.62,2.4],[26,"Sindhupalchok","Bagmati",85.68,27.95,2.8],
  [27,"Kavrepalanchok","Bagmati",85.53,27.53,1.9],[28,"Lalitpur","Bagmati",85.32,27.67,1.0],
  [29,"Bhaktapur","Bagmati",85.43,27.67,0.7],[30,"Kathmandu","Bagmati",85.32,27.72,1.1],
  [31,"Nuwakot","Bagmati",85.17,27.98,2.2],[32,"Rasuwa","Bagmati",85.15,28.18,2.0],
  [33,"Dhading","Bagmati",84.92,27.87,2.5],[34,"Makwanpur","Bagmati",84.97,27.42,2.8],
  [35,"Chitwan","Bagmati",84.35,27.53,2.2],[36,"Gorkha","Gandaki",84.63,28.00,3.2],
  [37,"Manang","Gandaki",84.00,28.67,2.8],[38,"Mustang","Gandaki",83.92,29.17,3.0],
  [39,"Myagdi","Gandaki",83.55,28.35,2.5],[40,"Kaski","Gandaki",83.98,28.22,2.0],
  [41,"Lamjung","Gandaki",84.35,28.27,2.3],[42,"Tanahun","Gandaki",84.22,27.97,1.9],
  [43,"Nawalpur","Gandaki",84.13,27.72,1.8],[44,"Syangja","Gandaki",83.80,28.07,1.7],
  [45,"Parbat","Gandaki",83.68,28.22,1.5],[46,"Baglung","Gandaki",83.58,28.27,2.0],
  [47,"Gulmi","Lumbini",83.25,28.07,1.8],[48,"Palpa","Lumbini",83.55,27.87,1.7],
  [49,"Nawalparasi E","Lumbini",83.65,27.62,1.9],[50,"Nawalparasi W","Lumbini",83.25,27.55,1.8],
  [51,"Rupandehi","Lumbini",83.45,27.50,1.6],[52,"Kapilvastu","Lumbini",83.05,27.60,1.7],
  [53,"Arghakhanchi","Lumbini",83.05,27.93,1.6],[54,"Pyuthan","Lumbini",82.87,28.08,1.8],
  [55,"Rolpa","Lumbini",82.65,28.28,2.1],[56,"Rukum E","Lumbini",82.63,28.55,2.0],
  [57,"Banke","Lumbini",81.62,28.05,1.9],[58,"Bardiya","Lumbini",81.47,28.22,2.2],
  [59,"Rukum W","Karnali",82.38,28.63,2.3],[60,"Salyan","Karnali",82.17,28.37,1.9],
  [61,"Dolpa","Karnali",82.92,28.98,4.5],[62,"Jumla","Karnali",82.17,29.28,2.8],
  [63,"Kalikot","Karnali",81.63,29.13,2.2],[64,"Mugu","Karnali",82.43,29.55,3.5],
  [65,"Humla","Karnali",81.87,30.07,3.8],[66,"Jajarkot","Karnali",82.22,28.72,2.0],
  [67,"Dailekh","Karnali",81.72,28.85,2.1],[68,"Surkhet","Karnali",81.60,28.60,2.4],
  [69,"Kailali","Sudurpashchim",80.98,28.72,3.2],[70,"Achham","Sudurpashchim",81.18,29.13,1.9],
  [71,"Doti","Sudurpashchim",80.98,29.27,1.8],[72,"Bajhang","Sudurpashchim",81.18,29.60,3.0],
  [73,"Bajura","Sudurpashchim",81.57,29.47,2.2],[74,"Kanchanpur","Sudurpashchim",80.38,28.83,1.8],
  [75,"Dadeldhura","Sudurpashchim",80.57,29.30,1.5],[76,"Baitadi","Sudurpashchim",80.45,29.55,1.7],
  [77,"Darchula","Sudurpashchim",80.55,29.87,2.5],
];

// Generate a realistic polygon for each district using its centroid + area
function makeHexPath(cx, cy, r, sides = 6, offsetAngle = 0) {
  return Array.from({ length: sides }, (_, i) => {
    const angle = (Math.PI * 2 * i) / sides + offsetAngle;
    const px = cx + r * Math.cos(angle);
    const py = cy + r * Math.sin(angle);
    return `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(" ") + " Z";
}

function Tooltip({ district, pos }) {
  if (!district) return null;
  const rl = getRiskLevel(district.score);
  return (
    <div style={{
      position: "fixed", left: pos.x + 14, top: pos.y - 10,
      zIndex: 9999, pointerEvents: "none",
      background: "rgba(6,10,20,0.97)",
      border: `1px solid ${rl.color}66`,
      borderRadius: 10, padding: "14px 16px", minWidth: 200,
      boxShadow: `0 8px 40px rgba(0,0,0,0.8), 0 0 30px ${rl.color}18`,
      backdropFilter: "blur(16px)",
    }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg,${rl.color},transparent)`, borderRadius: "10px 10px 0 0" }}/>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#e8f0fe", marginBottom: 2, fontFamily: "'Space Mono',monospace" }}>{district.name}</div>
      <div style={{ fontSize: 10, color: "#3d6080", fontFamily: "'Space Mono',monospace", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 12 }}>{district.province} Province</div>
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
          <span style={{ fontSize: 10, color: "#7fa8d4", fontFamily: "'Space Mono',monospace" }}>RISK SCORE</span>
          <span style={{ fontSize: 14, fontWeight: 700, color: rl.color, fontFamily: "'Space Mono',monospace" }}>{(district.score * 100).toFixed(0)}%</span>
        </div>
        <div style={{ height: 6, background: "rgba(45,90,140,0.25)", borderRadius: 3 }}>
          <div style={{ height: "100%", width: `${district.score * 100}%`, background: `linear-gradient(90deg,${rl.color},${rl.color}88)`, borderRadius: 3, boxShadow: `0 0 10px ${rl.color}66` }}/>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px" }}>
        {[
          { label: "RAINFALL",  value: `${district.rainfall} mm/d`, color: "#00d4ff" },
          { label: "ELEVATION", value: `${district.elevation}m`,    color: "#a0b4c8" },
          { label: "SLOPE",     value: `${district.slope}°`,        color: "#a0b4c8" },
          { label: "HIST. EVENTS", value: district.historicalEvents, color: rl.color },
        ].map(r => (
          <div key={r.label}>
            <div style={{ fontSize: 9, color: "#3d6080", fontFamily: "'Space Mono',monospace", letterSpacing: "0.08em", marginBottom: 2 }}>{r.label}</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: r.color, fontFamily: "'Space Mono',monospace" }}>{r.value}</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 12, textAlign: "center", padding: "4px 10px", borderRadius: 6, background: rl.bgColor, color: rl.textColor, fontSize: 10, fontFamily: "'Space Mono',monospace", letterSpacing: "0.12em", border: `1px solid ${rl.color}44` }}>
        ⚠ {rl.label} RISK ZONE
      </div>
    </div>
  );
}

export default function MapView({ districtRisk, selectedDistrict, onDistrictSelect }) {
  const containerRef = useRef(null);
  const [dims, setDims] = useState({ w: 900, h: 550 });
  const [tooltip, setTooltip] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef(null);

  const riskById = useMemo(() => {
    const map = {};
    districtRisk.forEach(d => { map[d.id] = d; });
    return map;
  }, [districtRisk]);

  useEffect(() => {
    const obs = new ResizeObserver(([e]) => setDims({ w: e.contentRect.width, h: e.contentRect.height }));
    if (containerRef.current) obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  const onWheel = (e) => { e.preventDefault(); setZoom(z => Math.min(Math.max(z * (e.deltaY < 0 ? 1.12 : 0.89), 0.5), 10)); };
  const onMouseDown = (e) => { if (e.button !== 0) return; setDragging(true); dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }; };
  const onMouseMove = (e) => { if (!dragging || !dragStart.current) return; setPan({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y }); };
  const onMouseUp = () => { setDragging(false); dragStart.current = null; };

  const W = dims.w, H = dims.h;

  // Calculate base radius from area and map scale
  const scaleX = W / (BOUNDS.maxLng - BOUNDS.minLng);
  const scaleY = H / (BOUNDS.maxLat - BOUNDS.minLat);
  const baseR = Math.min(scaleX, scaleY) * 0.38;

  const districts = useMemo(() => {
    return DISTRICT_GEODATA.map(([id, name, province, lng, lat, area]) => {
      const [cx, cy] = project(lng, lat, W, H);
      const r = baseR * Math.sqrt(area) * 0.52;
      // Vary shape slightly per district for organic look
      const sides = 5 + (id % 3); // 5, 6, or 7 sides
      const offsetAngle = (id * 0.37) % (Math.PI / sides);
      const path = makeHexPath(cx, cy, r, sides, offsetAngle);
      return { id, name, province, cx, cy, r, path };
    });
  }, [W, H, baseR]);

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: "100%", background: "#060a14", position: "relative", overflow: "hidden", cursor: dragging ? "grabbing" : "grab" }}
      onWheel={onWheel} onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
    >
      {/* Background atmosphere */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 80% 50% at 50% 60%, rgba(20,40,80,0.4) 0%, transparent 70%)", pointerEvents: "none" }}/>

      {/* Grid */}
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.08, pointerEvents: "none" }}>
        <defs>
          <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(100,160,255,1)" strokeWidth="0.5"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)"/>
      </svg>

      <svg width={W} height={H}
        style={{ position: "absolute", inset: 0, transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: "center" }}
      >
        <defs>
          <filter id="fc" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="6" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="fh" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="fs">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="rgba(0,0,0,0.7)"/>
          </filter>
          {/* Nepal silhouette gradient background */}
          <radialGradient id="nepalGlow" cx="55%" cy="55%" r="45%">
            <stop offset="0%" stopColor="rgba(26,122,255,0.06)"/>
            <stop offset="100%" stopColor="transparent"/>
          </radialGradient>
        </defs>

        <rect width={W} height={H} fill="#060a14"/>
        <ellipse cx={W * 0.52} cy={H * 0.54} rx={W * 0.44} ry={H * 0.32} fill="url(#nepalGlow)"/>

        {/* Himalayan range line at top */}
        <path
          d={`M ${W*0.05},${H*0.22} Q ${W*0.15},${H*0.12} ${W*0.25},${H*0.18} Q ${W*0.35},${H*0.08} ${W*0.45},${H*0.16} Q ${W*0.55},${H*0.06} ${W*0.65},${H*0.14} Q ${W*0.75},${H*0.04} ${W*0.85},${H*0.12} Q ${W*0.92},${H*0.08} ${W*0.98},${H*0.15}`}
          fill="none" stroke="rgba(180,210,255,0.12)" strokeWidth="1.5"
        />

        {/* Terai plains line at bottom */}
        <path
          d={`M ${W*0.22},${H*0.85} Q ${W*0.4},${H*0.88} ${W*0.6},${H*0.85} Q ${W*0.78},${H*0.88} ${W*0.95},${H*0.84}`}
          fill="none" stroke="rgba(0,180,80,0.08)" strokeWidth="1"
        />

        {/* Province boundary regions - subtle background tints */}
        {[
          { name:"KOSHI",         lng:87.20, lat:27.15, color:"rgba(0,212,255,0.04)"  },
          { name:"MADHESH",       lng:85.90, lat:26.72, color:"rgba(255,235,59,0.03)" },
          { name:"BAGMATI",       lng:85.42, lat:27.72, color:"rgba(156,39,176,0.04)" },
          { name:"GANDAKI",       lng:84.05, lat:28.30, color:"rgba(33,150,243,0.04)" },
          { name:"LUMBINI",       lng:83.05, lat:27.75, color:"rgba(76,175,80,0.04)"  },
          { name:"KARNALI",       lng:82.10, lat:29.10, color:"rgba(255,87,34,0.04)"  },
          { name:"SUDURPASHCHIM", lng:80.75, lat:29.25, color:"rgba(233,30,99,0.04)"  },
        ].map(p => {
          const [x, y] = project(p.lng, p.lat, W, H);
          return (
            <g key={p.name}>
              <ellipse cx={x} cy={y} rx={W*0.07} ry={H*0.12} fill={p.color}/>
              <text x={x} y={y + H*0.085} textAnchor="middle"
                fontSize="7" fill="rgba(125,168,212,0.35)" fontWeight="700"
                stroke="rgba(0,0,0,0.4)" strokeWidth="1.5" paintOrder="stroke"
                style={{ fontFamily: "'Space Mono',monospace", letterSpacing: "0.1em", pointerEvents: "none" }}
              >{p.name}</text>
            </g>
          );
        })}

        {/* Districts */}
        {districts.map(({ id, name, cx, cy, r, path }) => {
          const risk = riskById[id];
          const score = risk?.score ?? 0.25;
          const isSelected = selectedDistrict?.id === id;
          const isHovered = hovered === id;
          const isCritical = score >= 0.80;
          const alpha = isSelected || isHovered ? 0.90 : 0.70;
          const fill = getRiskFill(score, alpha);
          const stroke = getRiskStroke(score);

          return (
            <g key={id}
              onMouseEnter={(e) => { setHovered(id); if (risk) setTooltip(risk); setTooltipPos({ x: e.clientX, y: e.clientY }); }}
              onMouseMove={(e) => setTooltipPos({ x: e.clientX, y: e.clientY })}
              onMouseLeave={() => { setHovered(null); setTooltip(null); }}
              onClick={() => risk && onDistrictSelect(risk)}
              style={{ cursor: "pointer" }}
            >
              {/* Critical pulse ring */}
              {isCritical && (
                <circle cx={cx} cy={cy} r={r * 1.3} fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.2">
                  <animate attributeName="r" values={`${r*1.1};${r*1.7};${r*1.1}`} dur="2.5s" repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="0.3;0;0.3" dur="2.5s" repeatCount="indefinite"/>
                </circle>
              )}

              {/* Main shape */}
              <path
                d={path}
                fill={fill}
                stroke={isSelected ? "rgba(255,255,255,0.95)" : isHovered ? stroke : `${stroke}70`}
                strokeWidth={isSelected ? 2.5 : isHovered ? 2 : 0.8}
                filter={isCritical ? "url(#fc)" : isHovered ? "url(#fh)" : "url(#fs)"}
              />

              {/* Inner highlight */}
              <path
                d={makeHexPath(cx, cy - r * 0.08, r * 0.6, 6, 0)}
                fill="rgba(255,255,255,0.04)"
                pointerEvents="none"
              />

              {/* Label */}
              {(isSelected || isHovered || isCritical) && (
                <text x={cx} y={cy + (isCritical && !isHovered ? 2 : 0)}
                  textAnchor="middle" dominantBaseline="middle"
                  fontSize={isSelected ? "8.5" : "7.5"} fontWeight="700"
                  fill="white" fillOpacity="0.95"
                  stroke="rgba(0,0,0,0.95)" strokeWidth="2.5" paintOrder="stroke"
                  style={{ fontFamily: "'Space Mono',monospace", pointerEvents: "none", letterSpacing: "0.02em" }}
                >
                  {name.length > 10 ? name.slice(0, 10) + "…" : name}
                </text>
              )}

              {/* ⚠ warning for critical */}
              {isCritical && (
                <text x={cx} y={cy - r * 0.35}
                  textAnchor="middle" fontSize="9" style={{ pointerEvents: "none" }}>⚠</text>
              )}

              {/* Marching ants for selected */}
              {isSelected && (
                <path d={path} fill="none" stroke="white" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.75">
                  <animate attributeName="stroke-dashoffset" from="0" to="18" dur="0.6s" repeatCount="indefinite"/>
                </path>
              )}
            </g>
          );
        })}
      </svg>

      {/* Zoom controls */}
      <div style={{ position: "absolute", bottom: 90, right: 16, display: "flex", flexDirection: "column", gap: 4, zIndex: 10 }}>
        {[
          { label: "+", fn: () => setZoom(z => Math.min(z * 1.3, 10)) },
          { label: "⌂", fn: () => { setZoom(1); setPan({ x: 0, y: 0 }); } },
          { label: "−", fn: () => setZoom(z => Math.max(z * 0.77, 0.5)) },
        ].map(b => (
          <button key={b.label} onClick={b.fn}
            style={{ width: 32, height: 32, borderRadius: 6, border: "1px solid rgba(45,90,140,0.5)", background: "rgba(13,21,32,0.92)", color: "#7fa8d4", cursor: "pointer", fontSize: b.label === "⌂" ? 13 : 18, fontWeight: "bold", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(8px)", transition: "all 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(26,122,255,0.25)"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(13,21,32,0.92)"}
          >{b.label}</button>
        ))}
      </div>

      {/* Legend */}
      <div style={{ position: "absolute", top: 16, right: 16, background: "rgba(6,10,20,0.95)", border: "1px solid rgba(45,90,140,0.4)", borderRadius: 10, padding: "12px 16px", zIndex: 10, backdropFilter: "blur(16px)", boxShadow: "0 4px 32px rgba(0,0,0,0.6)" }}>
        <div style={{ fontSize: 9, fontFamily: "'Space Mono',monospace", color: "#3d6080", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 10 }}>RISK LEVEL</div>
        {[
          { label: "Critical", color: "#ff1744", range: "≥80%" },
          { label: "High",     color: "#ff6d00", range: "≥60%" },
          { label: "Moderate", color: "#ffc107", range: "≥40%" },
          { label: "Low",      color: "#00e676", range: "≥20%" },
          { label: "Minimal",  color: "#1de9b6", range: "<20%"  },
        ].map(l => (
          <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
            <div style={{ width: 14, height: 14, borderRadius: 3, background: l.color, boxShadow: `0 0 8px ${l.color}66`, flexShrink: 0 }}/>
            <span style={{ fontSize: 11, color: "#7fa8d4", fontFamily: "'Space Mono',monospace", flex: 1 }}>{l.label}</span>
            <span style={{ fontSize: 9, color: "#3d6080", fontFamily: "'Space Mono',monospace" }}>{l.range}</span>
          </div>
        ))}
        <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(45,90,140,0.3)", fontSize: 9, color: "#3d6080", fontFamily: "'Space Mono',monospace" }}>
          Scroll to zoom · Drag to pan
        </div>
      </div>

      {/* Data badge */}
      <div style={{ position: "absolute", bottom: 24, right: 16, background: "rgba(6,10,20,0.88)", border: "1px solid rgba(45,90,140,0.3)", borderRadius: 5, padding: "4px 10px", fontSize: 9, color: "#3d6080", fontFamily: "'Space Mono',monospace", letterSpacing: "0.06em", backdropFilter: "blur(8px)", zIndex: 10 }}>
        NASA IMERG · SRTM · BIPAD
      </div>

      <Tooltip district={tooltip} pos={tooltipPos} />
    </div>
  );
}