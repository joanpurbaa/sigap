// Display strings for officer updates, shared by QR Posko (12) and Riwayat (13).
import type { AcceptedUpdate } from '@/data/store';

const STATUS = { tersedia: 'Tersedia', terbatas: 'Hampir penuh', penuh: 'Penuh' };
export const updateTitle = ({ update: u }: AcceptedUpdate) =>
  u.kind === 'point' ? u.point.name : u.filled === undefined ? STATUS[u.status] : `${STATUS[u.status]} · ${u.filled} orang`;
