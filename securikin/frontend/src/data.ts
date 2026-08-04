/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User, Incident } from './types';

export const INITIAL_USERS: User[] = [
  {
    id: 'usr-1',
    name: 'John Doe',
    email: 'john.doe@securikin.gov',
    role: 'ADMIN',
    status: 'ACTIVE',
    lastActivity: 'Just now',
    avatarInitials: 'JD'
  },
  {
    id: 'usr-2',
    name: 'Sarah Connor',
    email: 's.connor@securikin.gov',
    role: 'RESPONDER',
    status: 'ACTIVE',
    lastActivity: '14 mins ago',
    avatarInitials: 'SC'
  },
  {
    id: 'usr-3',
    name: 'Marcus Bell',
    email: 'm.bell@securikin.gov',
    role: 'DISPATCHER',
    status: 'OFFLINE',
    lastActivity: '2 hours ago',
    avatarInitials: 'MB'
  },
  {
    id: 'usr-4',
    name: 'Elena Wright',
    email: 'e.wright@securikin.gov',
    role: 'RESPONDER',
    status: 'ACTIVE',
    lastActivity: '45 mins ago',
    avatarInitials: 'EW'
  },
  {
    id: 'usr-5',
    name: 'David Miller',
    email: 'd.miller@securikin.gov',
    role: 'ADMIN',
    status: 'ACTIVE',
    lastActivity: '1 hour ago',
    avatarInitials: 'DM'
  },
  {
    id: 'usr-6',
    name: 'Liam Carter',
    email: 'l.carter@securikin.gov',
    role: 'DISPATCHER',
    status: 'ACTIVE',
    lastActivity: '3 hour ago',
    avatarInitials: 'LC'
  },
  {
    id: 'usr-7',
    name: 'Sophia Gomez',
    email: 's.gomez@securikin.gov',
    role: 'RESPONDER',
    status: 'ACTIVE',
    lastActivity: '5 hours ago',
    avatarInitials: 'SG'
  },
  {
    id: 'usr-8',
    name: 'Jackson Vance',
    email: 'j.vance@securikin.gov',
    role: 'RESPONDER',
    status: 'OFFLINE',
    lastActivity: '1 day ago',
    avatarInitials: 'JV'
  },
  {
    id: 'usr-9',
    name: 'Olivia Nkosi',
    email: 'o.nkosi@securikin.gov',
    role: 'DISPATCHER',
    status: 'ACTIVE',
    lastActivity: '10 mins ago',
    avatarInitials: 'ON'
  },
  {
    id: 'usr-10',
    name: 'Ethan Hunt',
    email: 'e.hunt@securikin.gov',
    role: 'RESPONDER',
    status: 'ACTIVE',
    lastActivity: '12 hours ago',
    avatarInitials: 'EH'
  },
  {
    id: 'usr-11',
    name: 'Chloe Kabele',
    email: 'c.kabele@securikin.gov',
    role: 'ADMIN',
    status: 'OFFLINE',
    lastActivity: '2 days ago',
    avatarInitials: 'CK'
  },
  {
    id: 'usr-12',
    name: 'Lucas Mpolo',
    email: 'l.mpolo@securikin.gov',
    role: 'RESPONDER',
    status: 'ACTIVE',
    lastActivity: 'Just now',
    avatarInitials: 'LM'
  }
];

export const INITIAL_INCIDENTS: Incident[] = [
  {
    id: 'SK-482019',
    title: 'Armed Robbery Reported',
    type: 'Armed Robbery',
    severity: 'HIGH',
    time: '2 mins ago',
    timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    commune: 'Gombe',
    quartier: 'Haut-Gombe',
    avenue: 'Avenue de la Justice',
    houseNumber: '14A',
    latitude: -4.3160,
    longitude: 15.3120,
    status: 'Awaiting Dispatch',
    casualties: false,
    reporterName: 'Marcel Kabamba',
    reporterPhone: '+243 812 345 678'
  },
  {
    id: 'SK-910283',
    title: 'Property Vandalism',
    type: 'KULUNA Activity',
    severity: 'LOW',
    time: '14 mins ago',
    timestamp: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    commune: 'Lingwala',
    quartier: 'Singa Mopepe',
    avenue: 'Avenue Kabinda',
    houseNumber: '112',
    latitude: -4.3245,
    longitude: 15.3012,
    status: 'Under Review',
    casualties: false,
    reporterName: 'Jeanne Masengo',
    reporterPhone: '+243 899 112 233'
  },
  {
    id: 'SK-374921',
    title: 'Traffic Obstruction',
    type: 'Other',
    severity: 'MEDIUM',
    time: '28 mins ago',
    timestamp: new Date(Date.now() - 28 * 60 * 1000).toISOString(),
    commune: 'Bandalungwa',
    quartier: 'Bandal-Synkin',
    avenue: 'Avenue Kasa-Vubu',
    houseNumber: '489',
    latitude: -4.3310,
    longitude: 15.2980,
    status: 'Units Responding',
    casualties: false,
    reporterName: 'Alain Mpoyi',
    reporterPhone: '+243 821 556 778'
  },
  {
    id: 'SK-829103',
    title: 'Structure Fire Alert',
    type: 'Civil Unrest',
    severity: 'HIGH',
    time: '45 mins ago',
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    commune: 'Limete',
    quartier: 'Quartier Industriel',
    avenue: 'Avenue des Poids Lourds',
    houseNumber: '12',
    latitude: -4.3420,
    longitude: 15.3210,
    status: 'On-Site Assistance',
    casualties: true,
    casualtyCount: 3,
    casualtyDetails: 'Smoke inhalation, non-critical burns',
    reporterName: 'Chef de Brigade Limete',
    reporterPhone: '+243 855 001 002'
  }
];

// Helper to calculate relative times dynamically
export function getRelativeTimeString(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} mins ago`;
  
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hours ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} days ago`;
}
