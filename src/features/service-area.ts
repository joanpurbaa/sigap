// Pure service-area rule (no expo imports): Sigap only serves Bandung; any fix outside snaps to the city centre.
import type { LngLat } from '@/data/types';

export const SERVICE_BBOX: [number, number, number, number] = [107.24, -7.32, 107.95, -6.8]; // Kota + Kabupaten Bandung
export const COVERAGE_CENTER: LngLat = [107.61, -6.92]; // demo city centre, camera start + forced position

export const inServiceArea = ([lng, lat]: LngLat) =>
  lng >= SERVICE_BBOX[0] && lng <= SERVICE_BBOX[2] && lat >= SERVICE_BBOX[1] && lat <= SERVICE_BBOX[3];

/** Keep real fixes inside Bandung; outside ones become the centre and report `outside` for the pill. */
export const clampToService = (p: LngLat) => (inServiceArea(p) ? { at: p, outside: false } : { at: COVERAGE_CENTER, outside: true });
