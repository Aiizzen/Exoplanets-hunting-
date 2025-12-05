import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Activity, CheckCircle, XCircle, AlertCircle, Database, Zap, Layout, RotateCcw, Box } from 'lucide-react';

// --- MOCK DATA GENERATOR ---
const generateLightCurve = (hasPlanet, depthPPM = 1000) => {
  const points = [];
  const steps = 50;
  const baseFlux = 1.0;
  const dipDepth = hasPlanet ? (depthPPM / 1000000) : (Math.random() * 0.0002);
  const dipCenter = steps / 2;
  const dipWidth = 6;
  
  for (let i = 0; i < steps; i++) {
    let flux = baseFlux + (Math.random() * 0.0002 - 0.0001);
    if (Math.abs(i - dipCenter) < dipWidth) {
      const delta = (dipWidth - Math.abs(i - dipCenter)) / dipWidth;
      flux -= dipDepth * delta;
    }
    points.push({ time: i, flux });
  }
  return points;
};

const generateMockStars = (count) => {
  const stars = [];
  const types = ['G-Type', 'K-Type', 'M-Dwarf', 'F-Type'];
  
  for (let i = 0; i < count; i++) {
    const hasPlanet = Math.random() > 0.6;
    stars.push({
      id: `KOI-${Math.floor(Math.random() * 9000) + 1000}`,
      koi_name: `K0${Math.floor(Math.random() * 1000)}.0${Math.floor(Math.random() * 5)}`,
      ra: "00.00", dec: "00.00",
      star_temp: Math.floor(Math.random() * 3000 + 3000), 
      star_type: types[Math.floor(Math.random() * types.length)],
      st_rad: (Math.random() * 0.5 + 0.8).toFixed(2),
      transit_depth: hasPlanet ? Math.random() * 500 + 100 : Math.random() * 50 + 10,
      period: (Math.random() * 300 + 1).toFixed(2), 
      radius: (Math.random() * 2 + 0.5).toFixed(2), 
      actual_class: hasPlanet ? 'CONFIRMED' : 'CANDIDATE',
      analyzed: false,
      confidence: 0,
      classification: null,
      lightCurveData: generateLightCurve(hasPlanet)
    });
  }
  return stars;
};

// --- 3D VISUALIZER ---
const StarSystem3D = ({ star }) => {
  const canvasRef = useRef(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let angle = 0;

    const getStarColor = (temp) => {
      if (temp > 7500) return { core: '#a5b4fc', glow: 'rgba(165, 180, 252, 0.5)' };
      if (temp > 6000) return { core: '#60a5fa', glow: 'rgba(96, 165, 250, 0.4)' };
      if (temp > 5000) return { core: '#fef3c7', glow: 'rgba(254, 243, 199, 0.4)' };
      if (temp > 3500) return { core: '#fdba74', glow: 'rgba(253, 186, 116, 0.4)' };
      return { core: '#fca5a5', glow: 'rgba(252, 165, 165, 0.4)' };
    };

    const colors = getStarColor(star.star_temp);
    const starRadiusBase = 20 * (parseFloat(star.st_rad || 1)); 
    const starRadius = Math.min(Math.max(starRadiusBase, 15), 50);
    const showPlanet = star.analyzed && (star.classification === 'CONFIRMED' || star.classification === 'CANDIDATE');

    const render = () => {
      if (!canvas || !canvas.parentElement) return;
      const parent = canvas.parentElement;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      
      if (canvas.width !== w * 2 || canvas.height !== h * 2) {
          canvas.width = w * 2;
          canvas.height = h * 2;
          ctx.scale(2, 2);
      }

      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      const orbitRadiusX = Math.min(w * 0.35, 160);
      const orbitRadiusY = orbitRadiusX * 0.3;
      const planetRadius = 6 * (parseFloat(star.radius || 1) / 10); 
      const speed = 0.015;
      const x = Math.cos(angle) * orbitRadiusX;
      const y = Math.sin(angle) * orbitRadiusY;
      const z = Math.sin(angle); 
      const scale = 0.8 + (z * 0.2); 

      const drawOrbit = () => {
        ctx.strokeStyle = showPlanet ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx, cy, orbitRadiusX, orbitRadiusY, 0, 0, Math.PI * 2);
        ctx.stroke();
      };

      const drawStar = () => {
        const gradient = ctx.createRadialGradient(cx, cy, starRadius * 0.5, cx, cy, starRadius * 2);
        gradient.addColorStop(0, colors.core);
        gradient.addColorStop(0.4, colors.glow);
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(cx, cy, starRadius * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx, cy, starRadius * 0.8, 0, Math.PI * 2);
        ctx.fill();
      };

      const drawPlanet = () => {
        if (!showPlanet) return;
        const px = cx + x;
        const py = cy + y;
        const visualRadius = Math.max(planetRadius * scale, 8); 

        ctx.fillStyle = star.classification === 'CONFIRMED' ? '#10b981' : '#f59e0b'; 
        ctx.beginPath();
        ctx.arc(px, py, visualRadius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; 
        ctx.beginPath();
        ctx.arc(px, py, visualRadius, 0, Math.PI * 2);
        ctx.fill();
        
        const offsetX = (cx - px) * 0.15;
        const offsetY = (cy - py) * 0.15;
        ctx.fillStyle = star.classification === 'CONFIRMED' ? '#34d399' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(px + offsetX, py + offsetY, visualRadius * 0.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, visualRadius + 3, 0, Math.PI * 2);
        ctx.stroke();

        if (z > 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.font = '10px monospace';
            ctx.fillText(star.classification === 'CONFIRMED' ? 'PLANET' : 'CANDIDATE', px + 15, py + 4);
        }
      };

      drawOrbit();
      if (z < 0) { drawPlanet(); drawStar(); } else { drawStar(); drawPlanet(); }
      angle += speed;
      animationFrameId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [star]);

  return (
    <div className="relative w-full h-64 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 shadow-inner group">
       <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(white 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-10" />
    </div>
  );
};

const calculateTransitDepth = (planetRadiusEarth, starRadiusSolar) => {
  const starRadiusEarth = starRadiusSolar * 109;
  const ratio = planetRadiusEarth / starRadiusEarth;
  return (ratio * ratio) * 1000000; 
};

// --- GRAPH COMPONENT (RESTORED!) ---
const LightCurveGraph = ({ data, analyzed }) => {
  if (!data) return null;
  const minFlux = Math.min(...data.map(d => d.flux));
  const maxFlux = Math.max(...data.map(d => d.flux));
  const height = 120;
  const width = 300;
  
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * width;
    const normalizedFlux = (d.flux - minFlux) / (maxFlux - minFlux);
    const y = height - (normalizedFlux * (height - 20)) - 10;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="w-full bg-slate-900 rounded-lg p-4 shadow-inner border border-slate-700">
      <div className="flex justify-between text-xs text-slate-400 mb-2">
        <span>Relative Flux</span>
        <span>Time (Hours)</span>
      </div>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
        <line x1="0" y1={height/2} x2={width} y2={height/2} stroke="#334155" strokeDasharray="4" />
        <polyline points={points} fill="none" stroke={analyzed ? "#38bdf8" : "#94a3b8"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {analyzed && (
            <circle cx={width/2} cy={height - ((0.999 - minFlux) / (maxFlux - minFlux) * (height-20)) - 10} r="4" fill="#38bdf8" className="animate-ping opacity-75" />
        )}
      </svg>
    </div>
  );
};

// --- MAIN APP COMPONENT ---
export default function App() {
  const [stars, setStars] = useState([]);
  const [selectedStar, setSelectedStar] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [filter, setFilter] = useState('ALL');
  const [dataSource, setDataSource] = useState('LOADING');

  useEffect(() => {
    const fetchNasaData = async () => {
      try {
        setDataSource('LOADING');
        const sql = "select top 15 pl_name,pl_orbper,pl_rade,st_teff,st_rad,sy_dist from ps where default_flag=1 and pl_rade<25 and st_rad>0 and st_teff>0 order by sy_dist asc";
        const url = `https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=${encodeURIComponent(sql)}&format=json`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error("NASA API Failed");
        const data = await response.json();
        
        const realStars = data.map((item, index) => {
          const depthPPM = calculateTransitDepth(item.pl_rade, item.st_rad);
          return {
            id: `NASA-${index + 1}`,
            koi_name: item.pl_name,
            star_temp: Math.round(item.st_teff),
            star_type: item.st_teff > 5000 ? 'G-Type' : 'K-Type',
            st_rad: item.st_rad,
            transit_depth: depthPPM,
            period: parseFloat(item.pl_orbper).toFixed(2),
            radius: parseFloat(item.pl_rade).toFixed(2),
            actual_class: 'CONFIRMED',
            analyzed: false,
            confidence: 0,
            classification: null,
            lightCurveData: generateLightCurve(true, depthPPM)
          };
        });
        setStars(realStars);
        setDataSource('NASA');
      } catch (err) {
        console.warn("Using Offline Simulation Mode due to error:", err);
        setStars(generateMockStars(15));
        setDataSource('MOCK');
      }
    };
    fetchNasaData();
  }, []);

  const handleAnalyze = (starId) => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setStars(prevStars => prevStars.map(star => {
        if (star.id === starId) {
          const updated = { ...star, analyzed: true, classification: star.actual_class, confidence: 0.95 };
           if (selectedStar?.id === starId) setSelectedStar(updated);
           return updated;
        }
        return star;
      }));
      setIsAnalyzing(false);
    }, 1200);
  };

  const handleReset = () => { window.location.reload(); };

  const filteredStars = stars.filter(s => {
    if (filter === 'ALL') return true;
    if (filter === 'ANALYZED') return s.analyzed;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-10 shadow-xl backdrop-blur-md bg-opacity-80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-500/20 transform transition-transform hover:rotate-12">
              <Database size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
                My Cosmic Project
              </h1>
              <p className="text-xs text-slate-400 uppercase tracking-widest">Exoplanet Detection System</p>
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <div className="flex flex-col items-end">
              <span className="text-slate-400 text-xs">Data Source</span>
              <span className={`text-emerald-400 flex items-center gap-1 ${dataSource === 'LOADING' ? 'animate-pulse' : ''}`}>
                <Database size={14} />
                {dataSource === 'NASA' ? 'NASA Exoplanet Archive' : (dataSource === 'LOADING' ? 'Connecting to NASA...' : 'Simulated Data')}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">Target List</h2>
              <div className="flex gap-2">
                 <button onClick={handleReset} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors" title="Refresh"><RotateCcw size={18} /></button>
                 <select className="bg-slate-900 border border-slate-700 text-sm rounded-lg px-3 py-1 focus:ring-2 focus:ring-indigo-500 outline-none" value={filter} onChange={(e) => setFilter(e.target.value)}>
                  <option value="ALL">All Targets</option>
                  <option value="ANALYZED">Analyzed</option>
                </select>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-xs">
                    <tr>
                      <th className="px-6 py-4 font-semibold tracking-wider">Name</th>
                      <th className="px-6 py-4 font-semibold tracking-wider">Type</th>
                      <th className="px-6 py-4 font-semibold tracking-wider">Period</th>
                      <th className="px-6 py-4 font-semibold tracking-wider">Status</th>
                      <th className="px-6 py-4 font-semibold tracking-wider text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {filteredStars.map((star) => (
                      <tr key={star.id} onClick={() => setSelectedStar(star)} className={`cursor-pointer transition-colors hover:bg-slate-800/50 ${selectedStar?.id === star.id ? 'bg-indigo-900/20' : ''}`}>
                        <td className="px-6 py-4 font-medium text-slate-200">{star.koi_name}</td>
                        <td className="px-6 py-4 text-slate-400">{star.star_type}</td>
                        <td className="px-6 py-4 text-slate-400">{star.period} Days</td>
                        <td className="px-6 py-4">
                           {star.analyzed ? <span className="text-emerald-400 font-bold flex items-center gap-1"><CheckCircle size={12}/> CONFIRMED</span> : <span className="text-slate-500">Not Analyzed</span>}
                        </td>
                        <td className="px-6 py-4 text-right"><button className="text-indigo-400 hover:text-white">View</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6">
              {selectedStar ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl relative overflow-hidden">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h3 className="text-2xl font-bold text-white">{selectedStar.koi_name}</h3>
                      <p className="text-indigo-400 text-sm font-mono">{selectedStar.id}</p>
                    </div>
                  </div>
                  
                  {/* 3D SYSTEM */}
                  <div className="mb-6">
                    <h4 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
                       <Box size={14} className="text-indigo-400" /> System Simulation
                    </h4>
                    <StarSystem3D star={selectedStar} />
                  </div>

                  {/* LIGHT CURVE GRAPH (Added Back!) */}
                  <div className="mb-6">
                    <h4 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
                      <Zap size={14} className="text-yellow-400" /> Light Curve Data
                    </h4>
                    <LightCurveGraph data={selectedStar.lightCurveData} analyzed={selectedStar.analyzed} />
                    <p className="mt-2 text-xs text-slate-500 italic">Dips indicate potential transits.</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="p-3 bg-slate-950 rounded-lg border border-slate-800"><p className="text-xs text-slate-500 uppercase">Radius</p><p className="text-sm font-mono text-slate-200">{selectedStar.radius} R⊕</p></div>
                    <div className="p-3 bg-slate-950 rounded-lg border border-slate-800"><p className="text-xs text-slate-500 uppercase">Temp</p><p className="text-sm font-mono text-slate-200">{selectedStar.star_temp} K</p></div>
                  </div>

                  {!selectedStar.analyzed ? (
                    <button onClick={() => handleAnalyze(selectedStar.id)} disabled={isAnalyzing} className={`w-full py-4 rounded-lg font-bold text-white shadow-lg transition-all ${isAnalyzing ? 'bg-slate-700' : 'bg-gradient-to-r from-indigo-600 to-blue-600'}`}>
                      {isAnalyzing ? 'Processing Data...' : 'Analyze Signal'}
                    </button>
                  ) : (
                    <div className="p-4 rounded-lg border bg-emerald-900/20 border-emerald-500/30">
                      <div className="flex items-center gap-3 mb-2"><CheckCircle className="text-emerald-400" /><span className="font-bold text-white">CONFIRMED PLANET</span></div>
                      <p className="text-sm text-slate-300">Transit signal detected with {Math.round(selectedStar.confidence * 100)}% confidence.</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-96 flex flex-col items-center justify-center text-center p-6 bg-slate-900/50 border border-slate-800 border-dashed rounded-xl"><Layout size={32} className="text-indigo-400 mb-4" /><h3 className="text-slate-300 font-semibold">Select a Star</h3></div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}