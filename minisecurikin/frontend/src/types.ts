/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'RESPONDER' | 'DISPATCHER';
  status: 'ACTIVE' | 'OFFLINE';
  lastActivity: string;
  avatarInitials: string;
}

export interface Incident {
  id: string;
  title: string;
  type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  time: string; // User-friendly temporal string e.g., "Just now" or "14m ago"
  timestamp: string; // ISO date-time string
  commune: string;
  quartier?: string;
  avenue?: string;
  houseNumber?: string;
  latitude: number;
  longitude: number;
  status: string; // Active, Awaiting Dispatch, Units Responding, Under Review, Resolved, etc.
  casualties: boolean;
  casualtyCount?: number;
  casualtyDetails?: string;
  reporterName?: string;
  reporterPhone?: string;
}

export type ActiveView = 'dashboard' | 'incident-reporting' | 'user-management' | 'settings' | 'support' | 'drone-management';

export interface Drone {
  id: string;
  name: string;
  status: 'IDLE' | 'LAUNCHING' | 'ENROUTE' | 'ON_SCENE' | 'RETURNING' | 'LANDING' | 'OFFLINE';
  battery: number;
  latitude: number;
  longitude: number;
  altitude: number;
  speed: number;
}

export interface Station {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export interface Mission {
  id: string;
  incidentId: string;
  droneId: string;
  stationId: string;
  status: 'QUEUED' | 'LAUNCHING' | 'ENROUTE' | 'ON_SCENE' | 'RETURNING' | 'LANDING' | 'DOCKED' | 'CANCELLED';
  startTime: string;
  endTime: string | null;
  routeWaypoints: Array<{ lat: number; lon: number }>;
  currentWaypointIndex: number;
  isReturning: boolean;
}

