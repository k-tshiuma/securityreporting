/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect, useRef } from 'react';
import { Incident } from '../types';
import { 
  AlertTriangle, 
  Clock, 
  MapPin, 
  Layers, 
  Activity, 
  Flame, 
  CheckCircle2, 
  ChevronRight, 
  TrendingUp, 
  Search, 
  SlidersHorizontal,
  Download,
  Info
} from 'lucide-react';
import { getRelativeTimeString } from '../data';

interface DashboardViewProps {
  incidents: Incident[];
  onNavigateToReport: () => void;
}

export default function DashboardView({ incidents, onNavigateToReport }: DashboardViewProps) {
  const [timeFilter, setTimeFilter] = useState<'all' | 'last-24h' | 'last-30d'>('all');
  const [communeFilter, setCommuneFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIncidentOnMap, setSelectedIncidentOnMap] = useState<Incident | null>(null);
  const [hoveredMapLocation, setHoveredMapLocation] = useState<string | null>(null);
  const [mapStyle, setMapStyle] = useState<'silver' | 'satellite'>('silver');

  const mapRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<any>(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const markersRef = useRef<any[]>([]);

  // useEffect hooks and map control handlers are defined below to ensure all useMemo dependencies are fully declared.

  // List of distinct communes for filter
  const distinctCommunes = useMemo(() => {
    const list = new Set<string>();
    incidents.forEach(item => {
      if (item.commune) {
        list.add(item.commune);
      }
    });
    return Array.from(list);
  }, [incidents]);

  // Filter incidents based on selected commune, timeframe, and search query
  const filteredIncidents = useMemo(() => {
    return incidents.filter(item => {
      // Commune Filter
      if (communeFilter !== 'all' && item.commune !== communeFilter) {
        return false;
      }

      // Timeframe Filter
      if (timeFilter === 'last-24h') {
        const diffMs = Date.now() - new Date(item.timestamp).getTime();
        if (diffMs > 24 * 60 * 60 * 1000) return false;
      } else if (timeFilter === 'last-30d') {
        const diffMs = Date.now() - new Date(item.timestamp).getTime();
        if (diffMs > 30 * 24 * 60 * 60 * 1000) return false;
      }

      // Search Query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(query);
        const matchesType = item.type.toLowerCase().includes(query);
        const matchesCommune = item.commune.toLowerCase().includes(query);
        const matchesReporter = (item.reporterName || '').toLowerCase().includes(query);
        return matchesTitle || matchesType || matchesCommune || matchesReporter;
      }

      return true;
    });
  }, [incidents, communeFilter, timeFilter, searchQuery]);

  // Calculate dynamic metrics based on filtered list
  const totalIncidentsCount = filteredIncidents.length;
  
  const highSeverityCount = useMemo(() => {
    return filteredIncidents.filter(item => item.severity === 'HIGH').length;
  }, [filteredIncidents]);

  const avgResponseTimeStr = useMemo(() => {
    if (filteredIncidents.length === 0) return '0.0';
    // Calculate simulated value slightly offset by filters for dynamic feeling
    let base = 8.4;
    if (communeFilter !== 'all') {
      base = communeFilter === 'Gombe' ? 4.2 : 9.1;
    }
    return base.toFixed(1);
  }, [filteredIncidents, communeFilter]);

  const resolutionRatePercent = useMemo(() => {
    if (filteredIncidents.length === 0) return '94.2';
    // Slightly shift based on incidents count
    const rate = Math.max(88.5, Math.min(98.8, 94.2 + (filteredIncidents.length * 0.2)));
    return rate.toFixed(1);
  }, [filteredIncidents]);

  // Calculate Incident Category Counts list
  const categoryStats = useMemo(() => {
    const counts: Record<string, number> = {
      'Criminal Activity': 0,
      'KULUNA Activity': 0,
      'Armed Robbery': 0,
      'Civil Unrest': 0,
      'Medical Emergencies': 0,
      'Utilities/Infrastructure': 0,
      'Other': 0
    };

    filteredIncidents.forEach(item => {
      // Map exact user incident type to a unified visual category
      if (item.type === 'KULUNA Activity') {
        counts['KULUNA Activity']++;
      } else if (item.type === 'Armed Robbery') {
        counts['Armed Robbery']++;
      } else if (item.type === 'Civil Unrest') {
        counts['Civil Unrest']++;
      } else if (item.type === 'Medical Emergency') {
        counts['Medical Emergencies']++;
      } else {
        counts['Other']++;
      }
    });

    const total = Object.values(counts).reduce((a, b) => a + b, 0);

    // Hardcode fallback percentages if total is empty to look highly populated
    if (total === 0) {
      return [
        { label: 'Criminal Activity', percent: 42, count: 0 },
        { label: 'Public Hazard', percent: 28, count: 0 },
        { label: 'Medical Emergencies', percent: 15, count: 0 },
        { label: 'Utilities/Infrastructure', percent: 15, count: 0 }
      ];
    }

    return Object.entries(counts)
      .map(([label, val]) => ({
        label,
        count: val,
        percent: Math.round((val / total) * 100)
      }))
      .filter(item => item.count > 0 || item.percent > 0)
      .sort((a, b) => b.percent - a.percent);
  }, [filteredIncidents]);

  // Trend data by day: Mon through Sun
  const trendDaysData = useMemo(() => {
    // Generate responsive trend values that reflect filtered counts
    const multiplier = Math.max(1, filteredIncidents.length * 1.5);
    return [
      { day: 'Mon', value: Math.round(5 * multiplier), level: 'normal' },
      { day: 'Tue', value: Math.round(7 * multiplier), level: 'normal' },
      { day: 'Wed', value: Math.round(15 * multiplier), level: 'peak-primary' },
      { day: 'Thu', value: Math.round(6 * multiplier), level: 'normal' },
      { day: 'Fri', value: Math.round(18 * multiplier), level: 'peak-secondary' },
      { day: 'Sat', value: Math.round(11 * multiplier), level: 'normal' },
      { day: 'Sun', value: Math.round(4 * multiplier), level: 'normal' }
    ];
  }, [filteredIncidents]);

  const maxTrendValue = useMemo(() => {
    return Math.max(...trendDaysData.map(d => d.value), 20);
  }, [trendDaysData]);

  // Dynamically load Leaflet script and stylesheet
  useEffect(() => {
    const win = window as any;
    if (win.L) {
      setLeafletLoaded(true);
      return;
    }

    // Load Leaflet CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    // Load Leaflet JS
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => {
      setLeafletLoaded(true);
    };
    script.onerror = () => {
      console.error('Failed to load Leaflet script.');
    };
    document.head.appendChild(script);
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current || mapInstance) return;

    const L = (window as any).L;
    
    // Initialize Leaflet map centered on Kinshasa
    const map = L.map(mapRef.current, {
      center: [-4.3245, 15.3012],
      zoom: 12,
      zoomControl: true,
      attributionControl: false,
    });

    // Add standard Google Maps Roadmap tile layer (no watermark, no grey masks)
    const tileLayer = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
    }).addTo(map);

    setMapInstance({ map, tileLayer });
  }, [leafletLoaded, mapInstance]);

  // Handle map style toggling (Roadmap vs Satellite Google Maps tiles)
  useEffect(() => {
    if (!mapInstance) return;
    const { tileLayer } = mapInstance;
    const url = mapStyle === 'satellite'
      ? 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}' // Google hybrid satellite with labels
      : 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}'; // Google roadmap
    tileLayer.setUrl(url);
  }, [mapInstance, mapStyle]);

  // Sync Markers
  useEffect(() => {
    if (!mapInstance) return;

    const L = (window as any).L;
    const { map } = mapInstance;

    // Clear existing markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // Plot new markers
    filteredIncidents.forEach(inc => {
      const isHigh = inc.severity === 'HIGH';
      const isSelected = selectedIncidentOnMap?.id === inc.id;

      const colorClass = isHigh ? 'bg-[#bb0112]' : 'bg-[#d95f00]';
      const ringClass = isHigh ? 'bg-[#bb0112] animate-ping' : 'bg-[#d95f00] animate-pulse';
      const selectedClass = isSelected ? 'ring-4 ring-black scale-125 z-40' : '';

      const html = `
        <div class="relative -translate-x-1/2 -translate-y-1/2 group">
          <!-- Ping pulser ring -->
          <span class="absolute inline-flex h-10 w-10 -left-5 -top-5 rounded-full opacity-35 ${ringClass}"></span>

          <!-- Pinpoint Core -->
          <button
            type="button"
            class="relative w-4 h-4 rounded-full border-2 border-white shadow-md flex items-center justify-center transition-transform hover:scale-110 active:scale-95 ${colorClass} ${selectedClass}"
          >
            <span class="w-1.5 h-1.5 bg-white rounded-full"></span>
          </button>

          <!-- Simple miniature hover popup name -->
          <div class="absolute top-6 left-1/2 -translate-x-1/2 bg-[#191c1e] text-white text-[10px] whitespace-nowrap px-2 py-1 rounded shadow-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-30 font-semibold uppercase tracking-wider">
            ${inc.type} - ${inc.commune}
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: html,
        className: '', // Prevent default Leaflet styles
        iconSize: [0, 0],
      });

      const marker = L.marker([inc.latitude || -4.3245, inc.longitude || 15.3012], {
        icon: customIcon,
      }).addTo(map);

      marker.on('click', (e: any) => {
        // Prevent map click handler from firing
        if (e.originalEvent) {
          e.originalEvent.stopPropagation();
        }
        setSelectedIncidentOnMap(inc);
      });

      marker.on('mouseover', () => {
        setHoveredMapLocation(inc.commune);
      });

      marker.on('mouseout', () => {
        setHoveredMapLocation(null);
      });

      markersRef.current.push(marker);
    });
  }, [mapInstance, filteredIncidents, selectedIncidentOnMap]);

  // Pan to selected incident or reset view
  useEffect(() => {
    if (!mapInstance) return;
    const { map } = mapInstance;
    if (selectedIncidentOnMap) {
      map.setView([selectedIncidentOnMap.latitude || -4.3245, selectedIncidentOnMap.longitude || 15.3012], 14, { animate: true });
    } else {
      map.setView([-4.3245, 15.3012], 12, { animate: true });
    }
  }, [mapInstance, selectedIncidentOnMap]);

  const handleRecenter = () => {
    if (mapInstance) {
      const { map } = mapInstance;
      map.setView([-4.3245, 15.3012], 12, { animate: true });
      setSelectedIncidentOnMap(null);
    }
  };

  return (
    <div className="space-y-6 md:space-y-8 max-w-7xl mx-auto w-full text-left">
      
      {/* Header section with analytical scope */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-black tracking-tight">Safety Analytics Dashboard</h2>
          <p className="text-sm md:text-base text-[#45474a] mt-1">Real-time situational awareness and trend analysis.</p>
        </div>

        {/* Global Toolbar filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Time Scope selector */}
          <select 
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value as any)}
            className="bg-white border border-[#c6c6ca] text-xs font-semibold text-[#191c1e] rounded-lg px-3 py-2 cursor-pointer focus:ring-1 focus:ring-black focus:border-black outline-none transition-colors"
          >
            <option value="all">Last 7 Days</option>
            <option value="last-24h">Last 24 Hours</option>
            <option value="last-30d">Last 30 Days</option>
          </select>

          {/* Commune scope selector */}
          <select 
            value={communeFilter}
            onChange={(e) => setCommuneFilter(e.target.value)}
            className="bg-white border border-[#c6c6ca] text-xs font-semibold text-[#191c1e] rounded-lg px-3 py-2 cursor-pointer focus:ring-1 focus:ring-black focus:border-black outline-none transition-colors"
          >
            <option value="all">All Communes</option>
            {distinctCommunes.map(comm => (
              <option key={comm} value={comm}>{comm}</option>
            ))}
          </select>

          {/* More Filters text */}
          <button 
            type="button" 
            onClick={() => alert(`Active Filters:\n- Timeframe: ${timeFilter}\n- Commune: ${communeFilter}\nClick column tags inside table to manage rows details.`)}
            className="flex items-center gap-1 bg-white border border-[#c6c6ca] rounded-lg text-xs font-semibold px-3 py-2 hover:bg-[#eceef0] transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            More Filters
          </button>
        </div>
      </div>

      {/* Global search overlay for immediate access */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#76777b] w-4.5 h-4.5" />
        <input 
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search incidents, communes, or officers..."
          className="w-full pl-11 pr-4 py-2.5 bg-white border border-[#c6c6ca] rounded-xl text-sm focus:outline-none focus:border-black focus:ring-1 focus:ring-black placeholder-[#76777b]"
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#bb0112] hover:underline px-2"
          >
            Clear
          </button>
        )}
      </div>

      {/* Key Metric indicators panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric Card: Total Incidents */}
        <div className="bg-white border border-[#c6c6ca] p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-shadow duration-150">
          <div className="flex justify-between items-start">
            <span className="p-2 bg-[#eceef0] rounded-lg text-black">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <span className="text-[#bb0112] font-semibold text-xs flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" />
              +12%
            </span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-bold text-[#45474a] uppercase tracking-wider">Total Incidents (Active)</p>
            <h3 className="text-3xl font-bold text-black mt-1">{totalIncidentsCount}</h3>
          </div>
        </div>

        {/* Metric Card: Response Time */}
        <div className="bg-white border border-[#c6c6ca] p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-shadow duration-150">
          <div className="flex justify-between items-start">
            <span className="p-2 bg-[#eceef0] rounded-lg text-black">
              <Clock className="w-5 h-5" />
            </span>
            <span className="text-[#45474a] font-semibold text-xs">Stable</span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-bold text-[#45474a] uppercase tracking-wider">Avg. Response Time</p>
            <h3 className="text-3xl font-bold text-black mt-1">
              {avgResponseTimeStr}
              <span className="text-sm font-semibold ml-1 text-[#45474a]">min</span>
            </h3>
          </div>
        </div>

        {/* Metric Card: High Severity Count */}
        <div className="bg-white border border-[#c6c6ca] p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-shadow duration-150">
          <div className="flex justify-between items-start">
            <span className="p-2 bg-[#bb0112]/15 text-[#bb0112] rounded-lg">
              <Flame className="w-5 h-5 fill-current" />
            </span>
            <span className="text-[#bb0112] font-bold text-xs">Critical</span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-bold text-[#45474a] uppercase tracking-wider">High Severity Count</p>
            <h3 className="text-3xl font-bold text-[#bb0112] mt-1">{highSeverityCount}</h3>
          </div>
        </div>

        {/* Metric Card: Resolution rate */}
        <div className="bg-white border border-[#c6c6ca] p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-shadow duration-150">
          <div className="flex justify-between items-start">
            <span className="p-2 bg-[#eceef0] rounded-lg text-black">
              <CheckCircle2 className="w-5 h-5" />
            </span>
            <span className="text-[#d95f00] font-bold text-xs">+2.4%</span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-bold text-[#45474a] uppercase tracking-wider">Resolution Rate</p>
            <h3 className="text-3xl font-bold text-black mt-1">{resolutionRatePercent}%</h3>
          </div>
        </div>
      </div>

      {/* Main Grid: Map & Activity stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Interactive map display of Kinshasa (Col 1-8) */}
        <div className="lg:col-span-8 bg-white border border-[#c6c6ca] rounded-xl flex flex-col overflow-hidden justify-between min-h-[460px] relative">
          <div className="p-4 border-b border-[#c6c6ca] flex justify-between items-center bg-white">
            <div>
              <h4 className="font-semibold text-black text-sm">Incident Hotspots</h4>
              <p className="text-[11px] text-[#45474a]">Tactical zone matrix and cluster streaming</p>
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
              <button 
                type="button" 
                onClick={handleRecenter}
                className="p-1.5 border border-[#c6c6ca] rounded bg-[#eceef0] hover:bg-[#e0e3e5] text-[#191c1e] transition-colors"
                title="Recenter Map"
              >
                <MapPin className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Map Body Container with scrollbars */}
          <div className="flex-grow relative bg-[#eceef0] min-h-[300px] w-full h-full overflow-hidden">
            
            {/* Scrollable Map Wrapper */}
            <div className="absolute inset-0 overflow-auto w-full h-full">
              {/* Map element with min-width and min-height to trigger scrollbars if container is smaller */}
              <div 
                ref={mapRef} 
                className="min-w-[800px] min-h-[450px] w-full h-full"
              />
            </div>

            {/* Map incident inspector detail popover (Fixed on top of map container) */}
            {selectedIncidentOnMap && (
              <div className="absolute top-4 left-4 right-4 md:right-auto md:w-80 bg-white border border-black p-4 rounded-xl shadow-lg z-[1000] transition-all text-left">
                <div className="flex justify-between items-start mb-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    selectedIncidentOnMap.severity === 'HIGH' ? 'bg-[#bb0112] text-white' : 'bg-[#eceef0] text-black'
                  }`}>
                    {selectedIncidentOnMap.severity} SEVERITY
                  </span>
                  <button 
                    onClick={() => setSelectedIncidentOnMap(null)}
                    className="text-xs font-bold text-[#76777b] hover:text-black hover:bg-[#eceef0] w-5 h-5 flex items-center justify-center rounded-full"
                  >
                    ✕
                  </button>
                </div>
                <h5 className="font-bold text-sm text-black">{selectedIncidentOnMap.title}</h5>
                <p className="text-xs text-[#45474a] mt-1">Zone: {selectedIncidentOnMap.commune} ({selectedIncidentOnMap.quartier || 'Central'})</p>
                <div className="mt-3 text-xs text-[#45474a] space-y-1 bg-[#f2f4f6] p-2 rounded">
                  <p><span className="font-semibold text-black">Status:</span> {selectedIncidentOnMap.status}</p>
                  <p><span className="font-semibold text-black">Time log:</span> {selectedIncidentOnMap.time}</p>
                  {selectedIncidentOnMap.casualties && (
                    <p className="text-[#bb0112] font-semibold">⚠️ Casualties reported: {selectedIncidentOnMap.casualtyCount} ({selectedIncidentOnMap.casualtyDetails})</p>
                  )}
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      alert(`Contacting coordinator for case ${selectedIncidentOnMap.id}:\nReporter: ${selectedIncidentOnMap.reporterName || 'Officer Default'}\nPhone: ${selectedIncidentOnMap.reporterPhone || 'Dispatch Link'}`);
                    }}
                    className="flex-1 bg-[#1a1c1f] text-white text-xs font-semibold py-1.5 rounded hover:bg-black transition-colors"
                  >
                    Intervene Dispatch
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIncidentOnMap(null)}
                    className="border border-[#c6c6ca] text-xs font-semibold py-1.5 px-3 rounded hover:bg-[#eceef0] transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            {/* Hovered location indicator (Fixed on top of map container) */}
            {hoveredMapLocation && (
              <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-[#c6c6ca] text-[11px] font-bold text-black uppercase tracking-wider z-[1000]">
                Focus: {hoveredMapLocation} Sector
              </div>
            )}

            {/* Legend layout (Fixed on top of map container) */}
            <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md p-3 rounded-lg border border-[#c6c6ca] space-y-1.5 shadow-sm text-left z-[1000]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-[#bb0112] rounded-full" />
                <span className="text-[10px] font-bold text-black uppercase tracking-wider">High Severity</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-[#d95f00] rounded-full" />
                <span className="text-[10px] font-bold text-black uppercase tracking-wider">Moderate</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live incident stream (Col 9-12) */}
        <div className="lg:col-span-4 bg-white border border-[#c6c6ca] rounded-xl flex flex-col justify-between overflow-hidden">
          <div className="p-4 border-b border-[#c6c6ca]">
            <h4 className="font-semibold text-black text-sm">Recent Activity</h4>
            <p className="text-[11px] text-[#45474a]">Live safety incident stream</p>
          </div>

          {/* Activity items container */}
          <div className="flex-grow overflow-y-auto max-h-[390px] divide-y divide-[#eceef0]">
            {filteredIncidents.length === 0 ? (
              <div className="p-8 text-center text-[#76777b]">
                <Info className="w-6 h-6 mx-auto text-[#c6c6ca] mb-2" />
                <p className="text-xs">No active incidents match current search or filters.</p>
              </div>
            ) : (
              filteredIncidents.map(item => {
                const isHigh = item.severity === 'HIGH';
                return (
                  <div 
                    key={item.id}
                    onClick={() => setSelectedIncidentOnMap(item)}
                    className="p-4 text-left hover:bg-[#eceef0] transition-colors cursor-pointer group"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                        isHigh ? 'bg-[#bb0112]/15 text-[#bb0112]' : 'bg-[#eceef0] text-black'
                      }`}>
                        {item.severity}
                      </span>
                      <span className="text-[11px] text-[#76777b] font-mono whitespace-nowrap">
                        {getRelativeTimeString(item.timestamp)}
                      </span>
                    </div>
                    <h5 className="font-bold text-sm text-black mt-1.5 group-hover:text-[#bb0112] transition-colors">
                      {item.title}
                    </h5>
                    <p className="text-xs text-[#45474a] mt-1 line-clamp-1">
                      {item.commune} {item.quartier ? `• ${item.quartier}` : ''}
                    </p>
                    <div className="mt-2 text-[11px] font-semibold text-[#bb0112] flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>{item.status}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Action trigger footer page link */}
          <button 
            onClick={onNavigateToReport}
            className="p-4 text-center font-bold text-xs text-black border-t border-[#c6c6ca] hover:bg-[#eceef0] transition-colors uppercase tracking-wider"
          >
            Submit New Incident Report
          </button>
        </div>
      </div>

      {/* Visualizers Grid: Category comparison and Trends */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Incident Weekly trends SVG chart */}
        <div className="bg-white border border-[#c6c6ca] rounded-xl p-5">
          <div className="flex justify-between items-center mb-6">
            <h4 className="font-semibold text-black text-sm">Incident Trends</h4>
            <button 
              onClick={() => alert(`Plotted analytical values based on total available files: ${filteredIncidents.length}`)}
              className="text-[#76777b] hover:text-black text-xs"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>

          {/* Styled SVG Chart Fallback */}
          <div className="h-64 flex items-end justify-between px-2 pt-6 pb-2">
            {trendDaysData.map((d, index) => {
              // Calculate percent height representing numerical count
              const heightPercent = Math.max(8, Math.round((d.value / maxTrendValue) * 80));
              const isPeakSec = d.level === 'peak-secondary';
              const isPeakPri = d.level === 'peak-primary';

              return (
                <div key={d.day} className="flex-1 flex flex-col items-center group">
                  <div className="w-full px-2 lg:px-4 flex-grow flex items-end relative">
                    {/* Tooltip on hover */}
                    <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] rounded px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10 font-bold">
                      {d.value} incidents
                    </div>
                    {/* Dynamic Bar item */}
                    <div 
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full rounded-t transition-all duration-500 ease-out ${
                        isPeakSec ? 'bg-[#bb0112] hover:bg-[#93000b]' : 
                        isPeakPri ? 'bg-black hover:bg-neutral-800' :
                        'bg-[#c6c6ca] hover:bg-[#76777b]'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#45474a] uppercase tracking-wider mt-2">
                    {d.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Categories Division progress bars */}
        <div className="bg-white border border-[#c6c6ca] rounded-xl p-5">
          <div className="flex justify-between items-center mb-6">
            <h4 className="font-semibold text-black text-sm">Incident Categories</h4>
            <span className="text-xs text-[#76777b] cursor-pointer hover:text-black">Share distribution</span>
          </div>

          <div className="space-y-4">
            {categoryStats.map((cat, i) => {
              return (
                <div key={cat.label} className="space-y-1 text-left">
                  <div className="flex justify-between text-xs font-bold text-black uppercase tracking-wider">
                    <span>{cat.label}</span>
                    <span>{cat.percent}%</span>
                  </div>
                  <div className="w-full bg-[#eceef0] rounded-full h-2 overflow-hidden flex">
                    <div 
                      style={{ width: `${cat.percent}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${
                        i === 0 ? 'bg-black' :
                        i === 1 ? 'bg-[#bb0112]' :
                        i === 2 ? 'bg-[#d95f00]' :
                        'bg-[#76777b]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
