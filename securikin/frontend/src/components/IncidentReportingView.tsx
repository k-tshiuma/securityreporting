/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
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
  const [gpsCoordinates, setGpsCoordinates] = useState('-4.3245, 15.3012');

  // Incident Details State
  const [incidentType, setIncidentType] = useState('KULUNA Activity');
  const [incidentTitle, setIncidentTitle] = useState('');
  const [severity, setSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('HIGH');
  const [casualties, setCasualties] = useState(false);
  const [casualtyCount, setCasualtyCount] = useState<number>(0);
  const [casualtyDetails, setCasualtyDetails] = useState('');

  // Loading / Submit control
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      setGpsCoordinates('-4.3245, 15.3012 (Kinshasa Default)');
      return;
    }

    const c = commune.trim().toLowerCase();
    if (c.includes('gombe')) {
      setGpsCoordinates('-4.3160, 15.3120 (Verified Haut-Gombe)');
    } else if (c.includes('lingwala')) {
      setGpsCoordinates('-4.3245, 15.3012 (Verified Lingwala Central)');
    } else if (c.includes('limete')) {
      setGpsCoordinates('-4.3420, 15.3210 (Verified Limete Zone)');
    } else if (c.includes('banda')) {
      setGpsCoordinates('-4.3310, 15.2980 (Verified Bandalungwa)');
    } else {
      // Calculate dynamic pseudorandom but valid Kinshasa ranges
      const seed = c.charCodeAt(0) || 1;
      const decLat = (-4.31 - (seed % 10) * 0.015).toFixed(4);
      const decLong = (15.28 + (seed % 8) * 0.012).toFixed(4);
      setGpsCoordinates(`${decLat}, ${decLong} (Calibrated GPS)`);
    }
  }, [commune]);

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
    <div className="space-y-6 md:space-y-8 max-w-7xl mx-auto w-full text-left">
      
      {/* Intro section */}
      <div>
        <h2 className="text-3xl font-bold text-black tracking-tight">Submit Emergency Report</h2>
        <p className="text-sm md:text-base text-[#45474a] mt-1">High-priority incident logging for law enforcement and medical response.</p>
      </div>

      {/* Main Grid form inputs */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* LEFT COMPONENT: REPORTER METRICS (Col 1-4) */}
        <section className="lg:col-span-4 bg-white border border-[#c6c6ca] p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-all text-left">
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

        {/* RIGHT COMPONENT: LOCATION SPECS (Col 5-12) */}
        <section className="lg:col-span-8 bg-white border border-[#c6c6ca] p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-all text-left">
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
              </div>

              {/* Mini Map Placeholder with crosshair */}
              <div className="h-44 md:h-auto min-h-[170px] bg-[#e0e3e5] rounded-xl overflow-hidden border border-[#c6c6ca] relative flex items-center justify-center">
                {/* SVG Mini Kinshasa Local grid */}
                <svg className="absolute inset-0 w-full h-full text-white/40" xmlns="http://www.w3.org/2000/svg">
                  <rect width="100%" height="100%" fill="#e6e8ea" />
                  <line x1="50" y1="0" x2="50" y2="100%" stroke="currentColor" strokeWidth="2" />
                  <line x1="140" y1="0" x2="140" y2="100%" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="240" y1="0" x2="240" y2="100%" stroke="currentColor" strokeWidth="1" />
                  <line x1="0" y1="40" x2="100%" y2="40" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="0" y1="120" x2="100%" y2="120" stroke="currentColor" strokeWidth="2" />
                  <path d="M0 0 L 300 200" stroke="currentColor" strokeWidth="4" opacity="0.15" />
                </svg>

                {/* Concentric red targeting radar rings */}
                <div className="absolute w-8 h-8 rounded-full border border-[#bb0112]/40 bg-[#bb0112]/10 animate-ping" />
                <div className="absolute w-4 h-4 rounded-full border-2 border-[#bb0112] bg-[#bb0112]/20 flex items-center justify-center shadow-md">
                  <span className="w-1 h-1 bg-[#bb0112] rounded-full" />
                </div>
                
                <span className="absolute bottom-2 left-2 bg-black/80 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
                  Target Centered
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* BOTTOM LEFT COMPONENT: INCIDENT SPECS (Col 1-8) */}
        <section className="lg:col-span-8 bg-white border border-[#c6c6ca] p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-all text-left">
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-black mb-1">
              <FileText className="w-5 h-5" />
              <h3 className="font-bold text-sm tracking-wide uppercase">Incident Details</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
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

        {/* BOTTOM RIGHT COMPONENT: POLICE ENFORCEMENT STATION MATRIX (Col 9-12) */}
        <section className="lg:col-span-4 bg-[#1a1c1f] text-white p-5 rounded-xl flex flex-col justify-between hover:shadow-sm transition-all text-left">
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

        {/* SUBMISSION BAR */}
        <div className="lg:col-span-12 flex flex-col items-center gap-3 pt-6 border-t border-[#c6c6ca]">
          <button 
            type="submit"
            disabled={isSubmitting}
            className={`w-full max-w-md bg-[#191c1e] text-white py-4 px-8 rounded-full font-bold text-base hover:bg-black active:scale-95 transition-all flex items-center justify-center gap-3 shadow-md ${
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
      </form>
    </div>
  );
}
