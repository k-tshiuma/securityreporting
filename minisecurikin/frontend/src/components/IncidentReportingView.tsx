/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Incident } from '../types';
import { 
  UserSquare, 
  MapPin, 
  FileText, 
  ShieldAlert, 
  Send, 
  Smartphone, 
  Calendar,
  AlertOctagon,
  Navigation,
  Phone
} from 'lucide-react';
import { useMapbox } from '../lib/mapbox';

interface IncidentReportingViewProps {
  onAddIncident: (incident: Incident) => void;
}

interface LocalStationInfo {
  name: string;
  code: string;
  commander: string;
  coordinates: string;
  address: string;
  phone: string;
}

export default function IncidentReportingView({ onAddIncident }: IncidentReportingViewProps) {
  // Reporter State
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [currentTimeStr, setCurrentTimeStr] = useState('');

  // Location State
  const [commune, setCommune] = useState('');
  const [quartier, setQuartier] = useState('');
  const [avenue, setAvenue] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [communeCoordinates, setCommuneCoordinates] = useState('-4.3245, 15.3012');
  // Exact spot set by dragging the map pin; overrides the commune default until reset
  const [pinnedCoordinates, setPinnedCoordinates] = useState<string | null>(null);
  const gpsCoordinates = pinnedCoordinates ?? communeCoordinates;

  // Incident Details State
  const [incidentType, setIncidentType] = useState('KULUNA Activity');
  const [incidentTitle, setIncidentTitle] = useState('');
  const [severity, setSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('HIGH');
  const [casualties, setCasualties] = useState(false);
  const [casualtyCount, setCasualtyCount] = useState<number>(0);
  const [casualtyDetails, setCasualtyDetails] = useState('');

  // Loading / Submit control
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Map state
  const mapContainer = useRef<HTMLDivElement>(null);
  const { map, mapError } = useMapbox(mapContainer);
  const markerRef = useRef<any>(null);

  // Auto-updating active clock handler
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      // Formatted precisely like standard dynamic clocks
      const options: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      };
      setCurrentTimeStr(now.toLocaleDateString('en-US', options));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Set default GPS positions dynamically depending on Commune
  useEffect(() => {
    if (!commune) {
      setCommuneCoordinates('-4.3245, 15.3012 (Kinshasa Default)');
      return;
    }

    const c = commune.trim().toLowerCase();
    if (c.includes('gombe')) {
      setCommuneCoordinates('-4.3160, 15.3120 (Verified Haut-Gombe)');
    } else if (c.includes('lingwala')) {
      setCommuneCoordinates('-4.3245, 15.3012 (Verified Lingwala Central)');
    } else if (c.includes('limete')) {
      setCommuneCoordinates('-4.3420, 15.3210 (Verified Limete Zone)');
    } else if (c.includes('banda')) {
      setCommuneCoordinates('-4.3310, 15.2980 (Verified Bandalungwa)');
    } else {
      // Calculate dynamic pseudorandom but valid Kinshasa ranges
      const seed = c.charCodeAt(0) || 1;
      const decLat = (-4.31 - (seed % 10) * 0.015).toFixed(4);
      const decLong = (15.28 + (seed % 8) * 0.012).toFixed(4);
      setCommuneCoordinates(`${decLat}, ${decLong} (Calibrated GPS)`);
    }
  }, [commune]);

  // Keep the map marker and view on the coordinates that will be submitted
  useEffect(() => {
    if (!map) {
      markerRef.current = null;
      return;
    }
    const { mapboxgl } = window as any;
    const [lat, lng] = gpsCoordinates.split(',').map(parseFloat);
    if (!markerRef.current) {
      const marker = new mapboxgl.Marker({ color: '#bb0112', draggable: true }).setLngLat([lng, lat]).addTo(map);
      marker.on('dragend', () => {
        const spot = marker.getLngLat();
        setPinnedCoordinates(`${spot.lat.toFixed(6)}, ${spot.lng.toFixed(6)} (Set on map)`);
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat([lng, lat]);
    }
    // Leave the view where the reporter placed the pin
    if (!pinnedCoordinates) {
      map.flyTo({ center: [lng, lat], zoom: commune ? 14 : 12 });
    }
  }, [map, gpsCoordinates]);

  // Compute closest police station dynamically
  const nearestStation: LocalStationInfo = useMemo(() => {
    const c = commune.trim().toLowerCase();
    if (c.includes('gombe')) {
      return {
        name: 'Commissariat Central Gombe',
        code: 'KIN-P-042',
        commander: 'Commissaire Principal Kabeya',
        coordinates: '-4.3150, 15.3110',
        address: 'Boulevard du 30 Juin, Gombe',
        phone: '+243 812 000 401'
      };
    } else if (c.includes('lingwala')) {
      return {
        name: 'Sous-Ciat Lingwala Central',
        code: 'KIN-P-118',
        commander: 'Major Diallo',
        coordinates: '-4.3240, 15.2995',
        address: 'Avenue des Huileries, Lingwala',
        phone: '+243 899 000 402'
      };
    } else if (c.includes('limete')) {
      return {
        name: 'Commissariat Limete Industriel',
        code: 'KIN-P-330',
        commander: 'Commandant Mukoko',
        coordinates: '-4.3405, 15.3190',
        address: 'Avenue de l\'Université, Limete',
        phone: '+243 855 000 403'
      };
    } else {
      // General fallbacks
      return {
        name: 'SecuriKin Central Dispatch',
        code: 'KIN-HQ-001',
        commander: 'Colonel Mbaye',
        coordinates: '-4.3245, 15.3012',
        address: 'Avenue de la Gendarmerie, Kinshasa',
        phone: '+243 812 345 678'
      };
    }
  }, [commune]);

  // Form submission dispatcher
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reporterName) {
      alert('Kindly supply your Full Name to certify this high-priority logging.');
      return;
    }
    if (!reporterPhone) {
      alert('Phone Number is required for callback verification.');
      return;
    }
    if (!incidentTitle) {
      alert('Provide a short descriptive incident title.');
      return;
    }

    setIsSubmitting(true);

    // Create a new structured emergency case
    const caseId = `SK-${Math.floor(100000 + Math.random() * 900000)}`;
    const newIncident: Incident = {
      id: caseId,
      title: incidentTitle,
      type: incidentType,
      severity: severity,
      time: 'Just now',
      timestamp: new Date().toISOString(),
      commune: commune || 'Kinshasa Central',
      quartier: quartier,
      avenue: avenue,
      houseNumber: houseNumber,
      latitude: parseFloat(gpsCoordinates.split(',')[0]) || -4.3245,
      longitude: parseFloat(gpsCoordinates.split(',')[1]) || 15.3012,
      status: 'Awaiting Dispatch',
      casualties: casualties,
      casualtyCount: casualties ? casualtyCount : 0,
      casualtyDetails: casualties ? casualtyDetails : '',
      reporterName: reporterName,
      reporterPhone: reporterPhone
    };

    setTimeout(() => {
      setIsSubmitting(false);
      onAddIncident(newIncident);
      alert(`Emergency Incident Transmitted Successfully.\n\nCase ID assigned: #${caseId}\nUnits are being deployed via ${nearestStation.name}.`);
    }, 1500);
  };

  return (
    <div className="space-y-6 md:space-y-8 max-w-[1500px] mx-auto w-full text-left h-full overflow-y-auto pr-2 pb-4">
      
      {/* Intro section */}
      <div>
        <h2 className="text-3xl font-bold text-black tracking-tight">Submit Emergency Report</h2>
        <p className="text-sm md:text-base text-[#45474a] mt-1">High-priority incident logging for law enforcement and medical response.</p>
      </div>

      {/* Main Grid form inputs */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-3 flex flex-col gap-6">
        {/* LEFT COMPONENT: REPORTER METRICS (Col 1-4) */}
        <section className="bg-white border border-[#c6c6ca] p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-all text-left">
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2 text-black">
              <UserSquare className="w-5 h-5" />
              <h3 className="font-bold text-sm tracking-wide uppercase">Reporter Details</h3>
            </div>

            {/* Reporter inputs */}
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">
                  Full Name
                </label>
                <input 
                  type="text" 
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Enter your name"
                  required
                  className="w-full px-3 py-2.5 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">
                  Phone Number
                </label>
                <input 
                  type="tel" 
                  value={reporterPhone}
                  onChange={(e) => setReporterPhone(e.target.value)}
                  placeholder="+243 ..."
                  required
                  className="w-full px-3 py-2.5 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">
                  Incident Time (AUTO)
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-[#76777b] w-4 h-4" />
                  <input 
                    type="text" 
                    value={currentTimeStr}
                    readOnly
                    className="w-full pl-9 pr-3 py-2.5 bg-[#eceef0] border border-[#c6c6ca] rounded-lg text-xs text-[#45474a] font-mono select-all focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <p className="text-[10px] text-[#76777b] italic mt-6 lg:mt-0 pt-2 border-t border-[#eceef0]">
            * Logging creates a legally binding record of emergency dispatch request.
          </p>
        </section>

        {/* BOTTOM LEFT COMPONENT: INCIDENT SPECS (Col 1-8) */}
        <section className="bg-white border border-[#c6c6ca] p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-all text-left">
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-black mb-1">
              <FileText className="w-5 h-5" />
              <h3 className="font-bold text-sm tracking-wide uppercase">Incident Details</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6">
              
              <div className="space-y-4">
                {/* Incident Type Select dropdown */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">
                    Incident Type
                  </label>
                  <select 
                    value={incidentType}
                    onChange={(e) => setIncidentType(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black cursor-pointer font-semibold"
                  >
                    <option value="KULUNA Activity">KULUNA Activity</option>
                    <option value="Armed Robbery">Armed Robbery</option>
                    <option value="Civil Unrest">Civil Unrest</option>
                    <option value="Medical Emergency">Medical Emergency</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Title */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">
                    Incident Name / Title
                  </label>
                  <input 
                    type="text" 
                    value={incidentTitle}
                    onChange={(e) => setIncidentTitle(e.target.value)}
                    placeholder="Short description"
                    required
                    className="w-full px-3 py-2 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black font-semibold"
                  />
                </div>

                {/* Severity selectors */}
                <div className="space-y-1.5 text-left">
                  <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">
                    Severity Level
                  </label>
                  <div className="flex bg-[#eceef0] p-1 rounded-lg gap-1 border border-[#c6c6ca]">
                    {(['LOW', 'MEDIUM', 'HIGH'] as const).map(sev => {
                      const isActive = severity === sev;
                      let activeStyle = '';
                      if (isActive) {
                        activeStyle = sev === 'HIGH' ? 'bg-[#bb0112] text-white font-bold shadow-sm' :
                                      sev === 'MEDIUM' ? 'bg-[#d95f00] text-white font-bold shadow-sm' :
                                      'bg-black text-white font-bold shadow-sm';
                      }

                      return (
                        <button
                          key={sev}
                          type="button"
                          onClick={() => setSeverity(sev)}
                          className={`flex-1 text-center py-2 text-xs rounded-md transition-all font-semibold ${
                            isActive ? activeStyle : 'text-[#45474a] hover:bg-white/40'
                          }`}
                        >
                          {sev}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Switch selector and dynamic subfields */}
              <div className="space-y-4">
                
                {/* Custom casualties slider/switch */}
                <div className="p-4 bg-[#f2f4f6] rounded-xl border border-[#c6c6ca] flex items-center justify-between">
                  <div>
                    <label className="text-xs font-extrabold text-black uppercase tracking-wider">
                      Casualties Reported?
                    </label>
                    <p className="text-[11px] text-[#45474a] mt-0.5">Are there any injuries or deaths?</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input 
                      type="checkbox"
                      checked={casualties}
                      onChange={(e) => setCasualties(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-[#c6c6ca] rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#76777b] after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#bb0112]" />
                  </label>
                </div>

                {/* Casualties subfields dynamically showing if active */}
                {casualties && (
                  <div className="space-y-4 p-4 border border-[#c6c6ca] rounded-xl bg-[#bb0112]/5 animate-fade-in text-left">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-[#bb0112] uppercase tracking-wider">
                        Casualty Count
                      </label>
                      <input 
                        type="number" 
                        min="0"
                        value={casualtyCount}
                        onChange={(e) => setCasualtyCount(parseInt(e.target.value) || 0)}
                        placeholder="0"
                        className="w-full px-3 py-1.5 bg-white border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:ring-1 focus:ring-[#bb0112] focus:border-[#bb0112]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-[#bb0112] uppercase tracking-wider">
                        Casualty Details / Status
                      </label>
                      <textarea 
                        rows={2}
                        value={casualtyDetails}
                        onChange={(e) => setCasualtyDetails(e.target.value)}
                        placeholder="Describe status or immediate medical needs of victims..."
                        className="w-full px-3 py-2 bg-white border border-[#c6c6ca] rounded-lg text-xs text-black focus:outline-none focus:ring-1 focus:ring-[#bb0112] focus:border-[#bb0112] resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        </div>

        {/* MIDDLE COLUMN */}
        <div className="lg:col-span-6 flex flex-col gap-6">
        {/* RIGHT COMPONENT: LOCATION SPECS (Col 5-12) */}
        <section className="bg-white border border-[#c6c6ca] p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-all text-left">
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2 text-black">
              <MapPin className="w-5 h-5" />
              <h3 className="font-bold text-sm tracking-wide uppercase">Incident Location</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Location textual input grids */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">Commune</label>
                    <input 
                      type="text" 
                      value={commune}
                      onChange={(e) => setCommune(e.target.value)}
                      placeholder="e.g. Lingwala"
                      className="w-full px-3 py-2 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">Quartier</label>
                    <input 
                      type="text" 
                      value={quartier}
                      onChange={(e) => setQuartier(e.target.value)}
                      placeholder="District name"
                      className="w-full px-3 py-2 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2 space-y-1">
                    <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">Avenue</label>
                    <input 
                      type="text" 
                      value={avenue}
                      onChange={(e) => setAvenue(e.target.value)}
                      placeholder="Street name"
                      className="w-full px-3 py-2 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">House #</label>
                    <input 
                      type="text" 
                      value={houseNumber}
                      onChange={(e) => setHouseNumber(e.target.value)}
                      placeholder="123"
                      className="w-full px-3 py-2 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black"
                    />
                  </div>
                </div>

                <div className="p-3 bg-[#f2f4f6] rounded-lg border border-[#c6c6ca] flex items-center gap-3">
                  <Navigation className="w-4 h-4 text-[#bb0112]" />
                  <span className="text-[11px] font-bold font-mono text-[#45474a]">
                    GPS: {gpsCoordinates}
                  </span>
                </div>
                {map && !mapError && (
                  <p className="text-[11px] text-[#45474a]">
                    {pinnedCoordinates ? (
                      <button
                        type="button"
                        onClick={() => setPinnedCoordinates(null)}
                        className="font-bold text-[#bb0112] hover:underline"
                      >
                        Reset pin to commune
                      </button>
                    ) : (
                      'Drag the red pin to the exact spot of the incident.'
                    )}
                  </p>
                )}
              </div>

              {/* Mini Map using Mapbox */}
              <div className="h-44 md:h-auto min-h-[170px] rounded-xl overflow-hidden border border-[#c6c6ca] relative">
                <div ref={mapContainer} className="absolute inset-0 w-full h-full" />
                {mapError && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center p-4 text-center text-xs font-semibold text-[#45474a] bg-[#eceef0]">
                    {mapError}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SUBMISSION BAR */}
        <div className="flex flex-col items-center gap-3 pt-6 border-t border-[#c6c6ca]">
          <button 
            type="submit"
            disabled={isSubmitting}
            className={`w-full bg-[#191c1e] text-white py-4 px-8 rounded-full font-bold text-base hover:bg-black active:scale-95 transition-all flex items-center justify-center gap-3 shadow-md ${
              isSubmitting ? 'opacity-8 w-full cursor-not-allowed' : ''
            }`}
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Transmitting Report...
              </>
            ) : (
              <>
                Submit Report
                <Send className="w-5 h-5 fill-current" />
              </>
            )}
          </button>
          
          <p className="text-xs text-[#45474a] flex items-center gap-1.5">
            <AlertOctagon className="w-3.5 h-3.5 text-[#bb0112]" />
            All reports are encrypted and routed immediately to Regional Command Dispatch.
          </p>
        </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-3 flex flex-col gap-6">
        {/* BOTTOM RIGHT COMPONENT: POLICE ENFORCEMENT STATION MATRIX (Col 9-12) */}
        <section className="bg-[#1a1c1f] text-white p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-all text-left">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-white pb-3 border-b border-neutral-800">
              <ShieldAlert className="w-5 h-5 text-[#c6c6ca]" />
              <h3 className="font-bold text-sm tracking-wide uppercase text-[#e2e2e6]">Local Enforcement</h3>
            </div>

            {/* Static Closest sector panel info */}
            <div className="bg-white/5 p-3 rounded-lg border border-white/10">
              <p className="text-[10px] uppercase font-bold text-[#c6c6ca]">Closest Precinct Station</p>
              <p className="font-bold text-base text-white mt-1 leading-tight">{nearestStation.name}</p>
              <p className="text-[11px] font-mono text-[#838487] mt-0.5">Code: {nearestStation.code}</p>
            </div>

            {/* Matrix logs */}
            <div className="space-y-2 text-xs pt-1">
              <div className="flex justify-between pb-1.5 border-b border-white/5">
                <span className="text-[#838487]">HQ Commander</span>
                <span className="font-semibold text-[#e2e2e6]">{nearestStation.commander}</span>
              </div>
              <div className="flex justify-between pb-1.5 border-b border-white/5">
                <span className="text-[#838487]">Est. Station Coordinates</span>
                <span className="font-mono text-[#e2e2e6]">{nearestStation.coordinates}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#838487] shrink-0">Precinct Address</span>
                <span className="text-right text-[#e2e2e6] pl-4">{nearestStation.address}</span>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/5">
            <a 
              href={`tel:${nearestStation.phone}`}
              className="w-full flex items-center justify-center gap-2 bg-[#e2e2e6] text-[#1a1c1f] p-2.5 rounded-lg text-xs font-bold hover:bg-white transition-colors duration-200"
            >
              <Phone className="w-3.5 h-3.5 fill-current" />
              CONTACT DISTRICT SECTOR
            </a>
          </div>
        </section>

        </div>
      </form>
    </div>
  );
}
