/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Drone, Station, Mission, Incident } from '../types';
import { 
  Radar, 
  Battery, 
  Signal, 
  Video, 
  MapPin, 
  ShieldAlert, 
  Sliders, 
  Play, 
  RefreshCw, 
  Navigation,
  Compass,
  AlertTriangle,
  RotateCcw,
  Zap,
  Activity,
  Layers
} from 'lucide-react';

interface DroneManagementViewProps {
  drones: Drone[];
  stations: Station[];
  missions: Mission[];
  incidents: Incident[];
  onLaunchMission: (incidentId: string, droneId: string, stationId: string) => Promise<void>;
  onTriggerRTL: (missionId: string) => Promise<void>;
}

export default function DroneManagementView({
  drones,
  stations,
  missions,
  incidents,
  onLaunchMission,
  onTriggerRTL
}: DroneManagementViewProps) {
  // Dispatch form states
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>('');
  const [selectedDroneId, setSelectedDroneId] = useState<string>('');
  const [selectedStationId, setSelectedStationId] = useState<string>('');
  const [showNFZWarning, setShowNFZWarning] = useState<boolean>(false);
  const [plannedPathLength, setPlannedPathLength] = useState<number | null>(null);

  // Active drone selection for telemetry panel & video feed
  const [focusedDroneId, setFocusedDroneId] = useState<string>('DRN-01');

  // Video view modes & gimbal state
  const [videoMode, setVideoMode] = useState<'normal' | 'thermal' | 'night'>('normal');
  const [gimbalPitch, setGimbalPitch] = useState<number>(-90); // looking straight down
  const [gimbalYaw, setGimbalYaw] = useState<number>(0);

  // Map state
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<any>(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [mapStyle, setMapStyle] = useState<'silver' | 'satellite'>('silver');

  const markersRef = useRef<any[]>([]);
  const pathLinesRef = useRef<any[]>([]);
  const nfzCirclesRef = useRef<any[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Constants for Restricted Zones (NFZs)
  const RESTRICTED_ZONES = useMemo(() => [
    { name: 'Gombe Presidential Palace', lat: -4.3030, lon: 15.2750, radius: 1200 },
    { name: 'Ndjili Airport Airspace', lat: -4.3850, lon: 15.4430, radius: 3500 }
  ], []);

  // Selected drone details
  const activeDrone = useMemo(() => {
    return drones.find(d => d.id === focusedDroneId) || drones[0] || null;
  }, [drones, focusedDroneId]);

  // Find active mission for focused drone
  const activeMission = useMemo(() => {
    if (!activeDrone) return null;
    return missions.find(m => m.droneId === activeDrone.id && m.status !== 'DOCKED' && m.status !== 'CANCELLED') || null;
  }, [missions, activeDrone]);

  // Filter incidents that are awaiting dispatch
  const dispatchableIncidents = useMemo(() => {
    return incidents.filter(inc => inc.status === 'Awaiting Dispatch' || inc.status === 'Units Responding');
  }, [incidents]);

  // Check if planned line segment crosses any restricted zone (simple preview check)
  useEffect(() => {
    if (!selectedIncidentId || !selectedStationId) {
      setShowNFZWarning(false);
      setPlannedPathLength(null);
      return;
    }
    const station = stations.find(s => s.id === selectedStationId);
    const incident = incidents.find(i => i.id === selectedIncidentId);
    if (!station || !incident) return;

    // Direct line segment
    const sx = station.longitude * 110700;
    const sy = station.latitude * 111000;
    const ex = incident.longitude * 110700;
    const ey = incident.latitude * 111000;

    let warning = false;
    for (const zone of RESTRICTED_ZONES) {
      const cx = zone.lon * 110700;
      const cy = zone.lat * 111000;
      const r = zone.radius;

      const vx = ex - sx;
      const vy = ey - sy;
      const lenSq = vx * vx + vy * vy;
      if (lenSq === 0) continue;

      const wx = cx - sx;
      const wy = cy - sy;
      let t = (wx * vx + wy * vy) / lenSq;
      t = Math.max(0, Math.min(1, t));

      const px = sx + t * vx;
      const py = sy + t * vy;

      const dist = Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
      if (dist < r) {
        warning = true;
      }
    }

    setShowNFZWarning(warning);

    // Calculate length
    const totalDist = Math.sqrt((ex - sx) * (ex - sx) + (ey - sy) * (ey - sy));
    setPlannedPathLength(Math.round(totalDist));
  }, [selectedIncidentId, selectedStationId, stations, incidents, RESTRICTED_ZONES]);

  // Load Leaflet dynamically
  useEffect(() => {
    const win = window as any;
    if (win.L) {
      setLeafletLoaded(true);
      return;
    }

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => setLeafletLoaded(true);
    document.head.appendChild(script);
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current || mapInstance) return;

    const L = (window as any).L;
    const map = L.map(mapRef.current, {
      center: [-4.3245, 15.3012],
      zoom: 12,
      zoomControl: true,
      attributionControl: false
    });

    const tileLayer = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20
    }).addTo(map);

    setMapInstance({ map, tileLayer });
  }, [leafletLoaded, mapInstance]);

  // Map Tile Toggle
  useEffect(() => {
    if (!mapInstance) return;
    const { tileLayer } = mapInstance;
    const url = mapStyle === 'satellite'
      ? 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'
      : 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';
    tileLayer.setUrl(url);
  }, [mapInstance, mapStyle]);

  // Render Markers and Paths
  useEffect(() => {
    if (!mapInstance) return;
    const L = (window as any).L;
    const { map } = mapInstance;

    // Clear existing
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];
    pathLinesRef.current.forEach(p => p.remove());
    pathLinesRef.current = [];
    nfzCirclesRef.current.forEach(c => c.remove());
    nfzCirclesRef.current = [];

    // 1. Draw NFZs
    RESTRICTED_ZONES.forEach(zone => {
      const circle = L.circle([zone.lat, zone.lon], {
        radius: zone.radius,
        color: '#dc2626',
        fillColor: '#ef4444',
        fillOpacity: 0.15,
        weight: 1.5,
        dashArray: '3, 6'
      }).addTo(map);
      
      // Simple tooltip
      circle.bindTooltip(`RESTRICTED AIRSPACE: ${zone.name}`, { sticky: true });
      nfzCirclesRef.current.push(circle);
    });

    // 2. Draw Stations
    stations.forEach(station => {
      const html = `
        <div class="relative -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <div class="w-7 h-7 rounded-full bg-blue-600 border-2 border-white shadow-lg flex items-center justify-center text-white">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <div class="bg-black/85 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow mt-1 whitespace-nowrap">
            ${station.id}
          </div>
        </div>
      `;
      const icon = L.divIcon({ html, className: '', iconSize: [0, 0] });
      const marker = L.marker([station.latitude, station.longitude], { icon }).addTo(map);
      markersRef.current.push(marker);
    });

    // 3. Draw Incidents
    incidents.forEach(inc => {
      const isHigh = inc.severity === 'HIGH';
      const isAwaiting = inc.status === 'Awaiting Dispatch';
      const color = isHigh ? '#bb0112' : '#d95f00';
      const html = `
        <div class="relative -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <span class="absolute inline-flex h-8 w-8 -left-4 -top-4 rounded-full opacity-35 animate-ping" style="background-color: ${color}"></span>
          <div class="w-4 h-4 rounded-full border-2 border-white shadow-md flex items-center justify-center" style="background-color: ${color}">
            <span class="w-1.5 h-1.5 bg-white rounded-full"></span>
          </div>
        </div>
      `;
      const icon = L.divIcon({ html, className: '', iconSize: [0, 0] });
      const marker = L.marker([inc.latitude, inc.longitude], { icon }).addTo(map);
      marker.bindTooltip(`[${inc.id}] ${inc.title} - ${inc.status}`, { direction: 'top' });
      markersRef.current.push(marker);
    });

    // 4. Draw Active Mission Routes and Drone Positions
    missions.forEach(mission => {
      if (mission.status === 'DOCKED' || mission.status === 'CANCELLED') return;
      const pts = mission.routeWaypoints.map(wp => [wp.lat, wp.lon]);

      // Route Polyline
      const line = L.polyline(pts, {
        color: '#3b82f6',
        weight: 3,
        dashArray: '5, 8',
        opacity: 0.8
      }).addTo(map);
      pathLinesRef.current.push(line);
    });

    // Drones Telemetry Markers
    drones.forEach(drone => {
      if (drone.status === 'OFFLINE') return;
      const isFocused = drone.id === focusedDroneId;
      const isIdle = drone.status === 'IDLE';
      const statusColor = isIdle ? 'bg-green-500' : 'bg-blue-500';
      const pulseRing = isIdle ? '' : 'absolute inline-flex h-10 w-10 -left-5 -top-5 rounded-full opacity-25 bg-blue-500 animate-ping';
      const focusedRing = isFocused ? 'ring-4 ring-black scale-125' : '';

      const html = `
        <div class="relative -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <span class="${pulseRing}"></span>
          <div class="w-8 h-8 rounded-full border-2 border-white shadow-xl flex items-center justify-center bg-slate-900 text-white ${focusedRing}">
            <svg class="w-5.5 h-5.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </div>
          <div class="flex items-center gap-1 bg-black/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow mt-1 whitespace-nowrap">
            <span class="w-1.5 h-1.5 rounded-full ${statusColor}"></span>
            ${drone.id} (${drone.battery}%)
          </div>
        </div>
      `;
      const icon = L.divIcon({ html, className: '', iconSize: [0, 0] });
      const marker = L.marker([drone.latitude, drone.longitude], { icon }).addTo(map);
      marker.on('click', () => setFocusedDroneId(drone.id));
      markersRef.current.push(marker);
    });

  }, [mapInstance, drones, stations, incidents, missions, focusedDroneId, RESTRICTED_ZONES]);

  // Telemetry Canvas HUD Simulator
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let offset = 0;

    const drawHUD = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const w = canvas.width;
      const h = canvas.height;

      // Draw background scanlines / matrix depending on video mode
      if (videoMode === 'thermal') {
        ctx.fillStyle = '#0f172a'; // Deep thermal blue
        ctx.fillRect(0, 0, w, h);
        
        // Draw moving warm heat blobs
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(w / 2 + Math.sin(offset * 0.05) * 50, h / 2 + Math.cos(offset * 0.03) * 30, 25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fbbf24'; // hot center
        ctx.beginPath();
        ctx.arc(w / 2 + Math.sin(offset * 0.05) * 50, h / 2 + Math.cos(offset * 0.03) * 30, 10, 0, Math.PI * 2);
        ctx.fill();

        // Draw static vehicle signatures
        ctx.fillStyle = '#475569';
        ctx.fillRect(100, 120, 60, 30);
        ctx.fillStyle = '#dc2626'; // hot engine
        ctx.fillRect(145, 125, 10, 20);
      } else if (videoMode === 'night') {
        ctx.fillStyle = '#062f17'; // Green phosphor night vision
        ctx.fillRect(0, 0, w, h);

        // Grid lines shifting
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.2;
        offset = (offset + 1) % 40;
        for (let x = offset; x < w; x += 40) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = offset; y < h; y += 40) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
        ctx.globalAlpha = 1.0;
      } else {
        // Normal Roadmap/Satellite Mock View
        ctx.fillStyle = '#334155'; // Dark blue-grey roadmap texture
        ctx.fillRect(0, 0, w, h);

        // Draw shifting vector maps
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        offset = (offset + 1.5) % 100;
        ctx.beginPath();
        ctx.moveTo(w / 2 - offset, 0); ctx.lineTo(w / 2 - offset, h);
        ctx.moveTo(0, h / 2 + offset / 2); ctx.lineTo(w, h / 2 + offset / 2);
        ctx.stroke();
      }

      // 2. HUD Crosshairs overlay
      ctx.strokeStyle = videoMode === 'night' ? '#10b981' : videoMode === 'thermal' ? '#f43f5e' : '#ffffff';
      ctx.lineWidth = 1.5;

      // Center crosshair
      ctx.beginPath();
      ctx.moveTo(w / 2 - 20, h / 2); ctx.lineTo(w / 2 - 5, h / 2);
      ctx.moveTo(w / 2 + 5, h / 2); ctx.lineTo(w / 2 + 20, h / 2);
      ctx.moveTo(w / 2, h / 2 - 20); ctx.lineTo(w / 2, h / 2 - 5);
      ctx.moveTo(w / 2, h / 2 + 5); ctx.lineTo(w / 2, h / 2 + 20);
      ctx.stroke();

      // Pitch Ladder ticks based on roll (simulated)
      ctx.save();
      ctx.translate(w / 2, h / 2);
      // rotate canvas based on roll
      ctx.rotate((Math.sin(offset * 0.02) * 3 * Math.PI) / 180);
      ctx.beginPath();
      // left bar
      ctx.moveTo(-80, -10); ctx.lineTo(-40, -10); ctx.lineTo(-40, 0);
      // right bar
      ctx.moveTo(80, -10); ctx.lineTo(40, -10); ctx.lineTo(40, 0);
      ctx.stroke();
      ctx.restore();

      // 3. Render gimbal yaw coordinate ticks
      ctx.fillStyle = ctx.strokeStyle;
      ctx.font = '9px monospace font-bold';
      ctx.textAlign = 'center';
      ctx.fillText(`GIMBAL PITCH: ${gimbalPitch}°  YAW: ${gimbalYaw}°`, w / 2, h - 15);

      // Target boxes (Thermal / Night mode locks)
      if (videoMode !== 'normal') {
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(w / 2 - 15 + Math.sin(offset * 0.05) * 50, h / 2 - 15 + Math.cos(offset * 0.03) * 30, 30, 30);
        ctx.stroke();
        ctx.fillText('TARGET LOCK (HUMAN)', w / 2 + Math.sin(offset * 0.05) * 50, h / 2 - 20 + Math.cos(offset * 0.03) * 30);
      }

      // Blinking Record Dot
      if (activeDrone && activeDrone.status !== 'IDLE') {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.globalAlpha = Math.floor(offset / 10) % 2 === 0 ? 1.0 : 0.2;
        ctx.arc(25, 25, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = '#ffffff';
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('LIVE STREAM FEED', 36, 28);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('CAMERA DOCKED (STANDBY)', 20, 28);
      }

      // Signal & GPS details overlay
      ctx.fillStyle = ctx.strokeStyle;
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`ALT: ${activeDrone?.altitude.toFixed(1) || '0.0'}m`, w - 20, 30);
      ctx.fillText(`SPD: ${activeDrone?.speed.toFixed(1) || '0.0'}m/s`, w - 20, 45);
      ctx.fillText(`BAT: ${activeDrone?.battery || '0'}%`, w - 20, 60);

      animationId = requestAnimationFrame(drawHUD);
    };

    drawHUD();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [videoMode, gimbalPitch, gimbalYaw, activeDrone]);

  // Dispatch Mission Form submission handler
  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncidentId || !selectedDroneId || !selectedStationId) {
      alert('Please fill out all dispatch criteria before arming launch.');
      return;
    }
    
    try {
      await onLaunchMission(selectedIncidentId, selectedDroneId, selectedStationId);
      // Reset form selection
      setSelectedIncidentId('');
      setSelectedDroneId('');
      setSelectedStationId('');
    } catch (err: any) {
      alert(err.message || 'Error occurred during drone dispatch launch.');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full text-left">
      
      {/* Dashboard Section Title */}
      <div>
        <h2 className="text-3xl font-bold text-black tracking-tight flex items-center gap-2">
          <Radar className="w-8 h-8 text-[#bb0112]" />
          Tactical Drone Dispatch Console
        </h2>
        <p className="text-sm md:text-base text-[#45474a] mt-1">
          BVLOS autonomous flight route planning, geofenced airspace bypass, and real-time payload camera surveillance.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* COL 1: Tactical Map + Live Video Stream HUD (Col 8) */}
        <div className="lg:col-span-8 space-y-6 flex flex-col justify-between">
          
          {/* Tactical Airspace Map */}
          <div className="bg-white border border-[#c6c6ca] rounded-xl flex flex-col overflow-hidden min-h-[420px] relative">
            <div className="p-4 border-b border-[#c6c6ca] flex justify-between items-center bg-white">
              <div>
                <h4 className="font-semibold text-black text-sm">Interactive Drone Tracker Map</h4>
                <p className="text-[11px] text-[#45474a]">Restricted airspaces (NFZ) and active mission telemetry</p>
              </div>
              <div className="flex gap-1.5">
                <button 
                  type="button" 
                  onClick={() => setMapStyle(prev => prev === 'silver' ? 'satellite' : 'silver')}
                  className={`p-1.5 border border-[#c6c6ca] rounded transition-colors ${
                    mapStyle === 'satellite' ? 'bg-black text-white' : 'bg-[#eceef0] hover:bg-[#e0e3e5] text-[#191c1e]'
                  }`}
                  title="Toggle Satellite View"
                >
                  <Layers className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-grow relative bg-[#eceef0] min-h-[340px] w-full h-full overflow-hidden">
              <div className="absolute inset-0 overflow-auto w-full h-full">
                <div ref={mapRef} className="min-w-[800px] min-h-[400px] w-full h-full" />
              </div>

              {/* Airspace Legend */}
              <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md p-3 rounded-lg border border-[#c6c6ca] space-y-1.5 shadow-sm text-left z-[1000]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full border border-red-600 bg-red-400/20" />
                  <span className="text-[10px] font-bold text-black uppercase tracking-wider">Restricted Airspace (NFZ)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                  <span className="text-[10px] font-bold text-black uppercase tracking-wider">Police Launchpad Hub</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-blue-400" />
                  <span className="text-[10px] font-bold text-black uppercase tracking-wider">Active Drone Unit</span>
                </div>
              </div>
            </div>
          </div>

          {/* Live Video HUD Simulator */}
          <div className="bg-slate-950 border-2 border-slate-900 text-white rounded-xl overflow-hidden p-4 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-blue-400" />
                <div>
                  <h4 className="font-semibold text-xs uppercase tracking-wider">Live Video Relay Feed</h4>
                  <p className="text-[10px] text-slate-400">Stream Source: {activeDrone?.name || 'STANDBY'}</p>
                </div>
              </div>
              
              {/* Relay Feed buttons */}
              <div className="flex gap-2">
                <button
                  onClick={() => setVideoMode('normal')}
                  className={`text-[10px] px-2 py-1 rounded font-bold uppercase transition-colors ${
                    videoMode === 'normal' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  RGB Normal
                </button>
                <button
                  onClick={() => setVideoMode('thermal')}
                  className={`text-[10px] px-2 py-1 rounded font-bold uppercase transition-colors ${
                    videoMode === 'thermal' ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Thermal FLIR
                </button>
                <button
                  onClick={() => setVideoMode('night')}
                  className={`text-[10px] px-2 py-1 rounded font-bold uppercase transition-colors ${
                    videoMode === 'night' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Night Vision
                </button>
              </div>
            </div>

            {/* Video Canvas Container */}
            <div className="relative aspect-video max-w-xl mx-auto border border-slate-800 rounded bg-slate-900 overflow-hidden shadow-2xl">
              <canvas 
                ref={canvasRef} 
                width={640} 
                height={360} 
                className="w-full h-full object-cover"
              />
            </div>

            {/* Gimbal Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-900/50 p-3 rounded">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
                  <span>Gimbal Camera Tilt (Pitch)</span>
                  <span>{gimbalPitch}°</span>
                </label>
                <input 
                  type="range" 
                  min={-90} 
                  max={0} 
                  value={gimbalPitch} 
                  onChange={(e) => setGimbalPitch(parseInt(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
                  <span>Gimbal Camera Pan (Yaw)</span>
                  <span>{gimbalYaw}°</span>
                </label>
                <input 
                  type="range" 
                  min={-180} 
                  max={180} 
                  value={gimbalYaw} 
                  onChange={(e) => setGimbalYaw(parseInt(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>
            </div>

          </div>

        </div>

        {/* COL 2: Flight Dispatcher Form & Active Telemetry Lists (Col 4) */}
        <div className="lg:col-span-4 space-y-6 flex flex-col justify-between">
          
          {/* Mission Dispatch Dispatcher Form */}
          <div className="bg-white border border-[#c6c6ca] rounded-xl p-5 space-y-5">
            <div>
              <h4 className="font-bold text-black text-sm uppercase tracking-wider">Mission Planner Dispatch</h4>
              <p className="text-[11px] text-[#76777b] mt-0.5">Select a triage case and assign the nearest launchpad drone.</p>
            </div>

            <form onSubmit={handleLaunch} className="space-y-4 text-xs">
              
              {/* Select Incident */}
              <div className="space-y-1.5">
                <label className="font-bold text-black uppercase tracking-wider">Triage Incident Case</label>
                <select
                  value={selectedIncidentId}
                  onChange={(e) => setSelectedIncidentId(e.target.value)}
                  className="w-full bg-white border border-[#c6c6ca] rounded-lg p-2.5 focus:ring-1 focus:ring-black outline-none font-semibold"
                >
                  <option value="">-- Choose Active Incident --</option>
                  {dispatchableIncidents.map(inc => (
                    <option key={inc.id} value={inc.id}>
                      [{inc.id}] {inc.title} - {inc.commune}
                    </option>
                  ))}
                </select>
              </div>

              {/* Select Drone */}
              <div className="space-y-1.5">
                <label className="font-bold text-black uppercase tracking-wider">Assign Drone Fleet Unit</label>
                <select
                  value={selectedDroneId}
                  onChange={(e) => setSelectedDroneId(e.target.value)}
                  className="w-full bg-white border border-[#c6c6ca] rounded-lg p-2.5 focus:ring-1 focus:ring-black outline-none font-semibold"
                >
                  <option value="">-- Choose Available Drone --</option>
                  {drones.map(drone => (
                    <option 
                      key={drone.id} 
                      value={drone.id}
                      disabled={drone.status !== 'IDLE' || drone.battery < 30}
                    >
                      {drone.name} [{drone.id}] - Bat: {drone.battery}% - {drone.status}
                    </option>
                  ))}
                </select>
              </div>

              {/* Select Launchpad Precinct */}
              <div className="space-y-1.5">
                <label className="font-bold text-black uppercase tracking-wider">Launchpad Precinct Station</label>
                <select
                  value={selectedStationId}
                  onChange={(e) => setSelectedStationId(e.target.value)}
                  className="w-full bg-white border border-[#c6c6ca] rounded-lg p-2.5 focus:ring-1 focus:ring-black outline-none font-semibold"
                >
                  <option value="">-- Choose Station Hub --</option>
                  {stations.map(station => (
                    <option key={station.id} value={station.id}>
                      {station.name} ({station.id})
                    </option>
                  ))}
                </select>
              </div>

              {/* Route calculation feedback */}
              {plannedPathLength !== null && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-600">
                    <span>Direct Air Path Distance:</span>
                    <span className="font-bold text-black">{(plannedPathLength / 1000).toFixed(2)} km</span>
                  </div>
                  {showNFZWarning ? (
                    <div className="flex items-center gap-1.5 text-[#ba1a1a] font-bold">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>Restricted Airspace Detected: Auto-Bypass Engaged</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-green-700 font-bold">
                      <Navigation className="w-4 h-4 shrink-0" />
                      <span>Airspace Clear: Point-to-Point Waypoints</span>
                    </div>
                  )}
                </div>
              )}

              {/* Submit Launch button */}
              <button
                type="submit"
                disabled={!selectedIncidentId || !selectedDroneId || !selectedStationId}
                className="w-full flex items-center justify-center gap-2 bg-[#bb0112] hover:bg-[#93000b] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold py-2.5 px-4 rounded-lg tracking-widest uppercase shadow transition-all duration-150 active:scale-95 text-xs"
              >
                <Play className="w-4 h-4 fill-current" />
                Arm & Launch Mission
              </button>

            </form>
          </div>

          {/* Real-time Telemetry Monitor Panel */}
          <div className="bg-slate-900 border border-slate-950 text-white rounded-xl p-5 space-y-4 flex-grow flex flex-col justify-between">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Signal className="w-4.5 h-4.5 text-blue-400" />
                <h4 className="font-bold text-xs uppercase tracking-wider">Drone Telemetry</h4>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Unit: {focusedDroneId}</span>
            </div>

            {activeDrone ? (
              <div className="space-y-4 text-xs font-mono">
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-800/50 p-2.5 rounded border border-slate-800">
                    <p className="text-[9px] uppercase tracking-wider text-slate-400">Unit Status</p>
                    <p className="text-sm font-bold text-blue-400 mt-0.5">{activeDrone.status}</p>
                  </div>
                  <div className="bg-slate-800/50 p-2.5 rounded border border-slate-800">
                    <p className="text-[9px] uppercase tracking-wider text-slate-400">Battery Level</p>
                    <p className={`text-sm font-bold mt-0.5 flex items-center gap-1 ${activeDrone.battery < 30 ? 'text-[#ffdbca]' : 'text-green-400'}`}>
                      <Battery className="w-4 h-4" />
                      {activeDrone.battery}%
                    </p>
                  </div>
                </div>

                <div className="bg-slate-800/30 p-3 rounded space-y-2 border border-slate-800/50 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Cruising Altitude:</span>
                    <span className="text-white font-bold">{activeDrone.altitude.toFixed(1)} m</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Flight Speed:</span>
                    <span className="text-white font-bold">{activeDrone.speed.toFixed(1)} m/s</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">GPS Latitude:</span>
                    <span className="text-white font-bold">{activeDrone.latitude.toFixed(6)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">GPS Longitude:</span>
                    <span className="text-white font-bold">{activeDrone.longitude.toFixed(6)}</span>
                  </div>
                </div>

                {/* Communication channels status */}
                <div className="space-y-2">
                  <p className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Control Plane Comm Links</p>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div className="flex items-center gap-1.5 text-green-400 font-bold bg-green-500/10 p-2 rounded">
                      <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                      4G/LTE Primary
                    </div>
                    <div className="flex items-center gap-1.5 text-blue-400 font-bold bg-blue-500/10 p-2 rounded">
                      <span className="w-2 h-2 rounded-full bg-blue-400" />
                      LoRa Failsafe
                    </div>
                  </div>
                </div>

                {/* Active flight controls */}
                {activeMission && (
                  <div className="pt-2 border-t border-slate-800 flex gap-2">
                    <button
                      onClick={async () => {
                        if (confirm(`Trigger emergency Return-to-Launch for mission ${activeMission.id}?`)) {
                          await onTriggerRTL(activeMission.id);
                        }
                      }}
                      className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded text-[11px] tracking-wide uppercase transition-colors"
                    >
                      Emergency RTL
                    </button>
                    <button
                      onClick={() => alert(`Connecting manual MAVLink control override... Command authorized.`)}
                      className="flex-1 border border-slate-600 hover:bg-slate-800 text-slate-200 py-2 rounded text-[11px] tracking-wide uppercase transition-colors"
                    >
                      Manual Override
                    </button>
                  </div>
                )}

              </div>
            ) : (
              <div className="p-8 text-center text-slate-500">
                No active drone fleet loaded.
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
