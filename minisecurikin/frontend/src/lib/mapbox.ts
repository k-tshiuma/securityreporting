/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Identical copy in securikin, droneview and minisecurikin: change all three together.

import { useEffect, useState } from 'react';

// The "standard" style requires Mapbox GL JS v3.
const MAPBOX_GL_URL = 'https://api.mapbox.com/mapbox-gl-js/v3.12.0/mapbox-gl';
const MAPBOX_STYLE = 'mapbox://styles/mapbox/standard';
const MAPBOX_TOKEN: string = (import.meta as any).env.VITE_MAPBOX_ACCESS_TOKEN || '';

// Mapbox uses [longitude, latitude]
export const KINSHASA_CENTER: [number, number] = [15.3012, -4.3245];
export const KINSHASA_ZOOM = 12;

let mapboxPromise: Promise<any> | null = null;

// Load Mapbox GL JS from the CDN once per page
function loadMapbox(): Promise<any> {
  const win = window as any;
  if (win.mapboxgl) return Promise.resolve(win.mapboxgl);

  if (!mapboxPromise) {
    mapboxPromise = new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `${MAPBOX_GL_URL}.css`;
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = `${MAPBOX_GL_URL}.js`;
      script.async = true;
      script.onload = () => resolve(win.mapboxgl);
      script.onerror = () => {
        mapboxPromise = null; // allow a retry on the next mount
        reject(new Error('Failed to load Mapbox GL JS'));
      };
      document.head.appendChild(script);
    });
  }
  return mapboxPromise;
}

/**
 * Creates a Mapbox map centred on Kinshasa inside `containerRef`.
 * `map` stays null until the style has loaded, so effects can safely add sources and markers to it.
 */
export function useMapbox(containerRef: { current: HTMLDivElement | null }) {
  const [map, setMap] = useState(null as any);
  const [mapError, setMapError] = useState(null as string | null);

  useEffect(() => {
    if (!MAPBOX_TOKEN) {
      console.error('VITE_MAPBOX_ACCESS_TOKEN is not set; the map cannot be displayed.');
      setMapError('Map unavailable: no Mapbox access token configured.');
      return;
    }

    let cancelled = false;
    let instance: any = null;
    // Mapbox only follows window resizes, not changes to its container
    const resizeObserver = new ResizeObserver(() => instance?.resize());

    loadMapbox()
      .then(mapboxgl => {
        if (cancelled || !containerRef.current) return;
        mapboxgl.accessToken = MAPBOX_TOKEN;
        instance = new mapboxgl.Map({
          container: containerRef.current,
          style: MAPBOX_STYLE,
          center: KINSHASA_CENTER,
          zoom: KINSHASA_ZOOM
        });
        resizeObserver.observe(containerRef.current);
        instance.addControl(new mapboxgl.NavigationControl(), 'top-right');
        instance.on('load', () => {
          if (!cancelled) setMap(instance);
        });
        instance.on('error', (e: any) => {
          console.error('Mapbox error:', e.error);
          const status = e.error?.status;
          if (!cancelled && (status === 401 || status === 403)) {
            setMapError('Map unavailable: the Mapbox access token was rejected.');
          }
        });
      })
      .catch(err => {
        console.error('Error initializing map:', err);
        if (!cancelled) setMapError('Map unavailable: Mapbox could not be loaded.');
      });

    return () => {
      cancelled = true;
      setMap(null);
      resizeObserver.disconnect();
      instance?.remove();
    };
  }, [containerRef]);

  return { map, mapError };
}
