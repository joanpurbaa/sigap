import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Map } from 'lucide-react-native';
import { useState } from 'react';

import { ScanCamera } from '@/components/scan/scan-camera';
import { RejectedSheet, ResultStats, ScanResultSheet } from '@/components/scan/scan-result-sheet';
import { acceptPackage, acceptUpdate } from '@/data/store';
import type { Verified } from '@/data/types';
import type { VerifiedUpdate } from '@/features/officer-wire';
import { verifyPackage, verifyUpdate } from '@/features/verify';

type Result = { ok: true; overline: string; title: string; desc: string; stats?: { fresh: number; upd: number; zones: number } }
  | { ok: false; overline?: string; title?: string };

function packageResult({ pkg }: Verified, dup: boolean): Result {
  const zones = pkg.points.filter((p) => p.cat === 'bahaya').length;
  const fresh = pkg.points.filter((p) => p.change === 'baru' && p.cat !== 'bahaya').length;
  const revokedOnly = !pkg.points.length && !pkg.announcements.length && !!pkg.revoked?.length;
  return { ok: true, overline: `Terverifikasi · ${pkg.issuer}`,
    title: dup ? 'Paket sudah ada' : revokedOnly ? 'Daftar petugas diperbarui' : `${pkg.points.length + pkg.announcements.length} perubahan diterima`,
    desc: `Paket #${pkg.id} · diteruskan via QR posko`,
    ...(revokedOnly ? {} : { stats: { fresh, upd: pkg.points.length - fresh - zones, zones } }) };
}
function updateResult({ cert, update: u }: VerifiedUpdate, dup: boolean): Result {
  const zones = u.kind === 'point' && u.point.cat === 'bahaya' ? 1 : 0;
  const upd = u.kind === 'status' ? 1 : 0;
  return { ok: true, overline: `Terverifikasi · ${cert.iss}`, title: dup ? 'Update sudah ada' : 'Update posko diterima',
    desc: `${u.kind === 'status' ? cert.post.name : u.point.name} · dari ${cert.name}`, stats: { fresh: 1 - upd - zones, upd, zones } };
}

/** The ONLY path from a QR to the store: Ed25519 gate first, then accept. */
function receive(data: string): Result {
  if (data.startsWith('SIGAPU1.')) {
    const r = verifyUpdate(data, Date.now());
    if (!r.ok) return r.reason === 'expired' ? { ok: false, overline: 'Ditolak · kunci petugas habis', title: 'Kunci petugas ini sudah habis' } : { ok: false };
    const got = acceptUpdate(r.value);
    return got === 'revoked' ? { ok: false, overline: 'Ditolak · kunci dicabut BPBD', title: 'Kunci petugas ini dicabut' } : updateResult(r.value, got === 'dup');
  }
  const r = verifyPackage(data);
  return r.ok ? packageResult(r.value, !acceptPackage(r.value, 'qr')) : { ok: false };
}

// 04 — Scan QR · 05 Terverifikasi · 06 Ditolak
export default function ScanScreen() {
  const [res, setRes] = useState<Result>();
  const again = () => setRes(undefined);
  const toMap = () => router.dismissTo('/');

  return (
    <ScanCamera title="Scan QR Posko" heading="Arahkan ke QR di posko" sub="Tanpa sinyal. Data langsung masuk ke peta." hint="Mencari QR resmi BPBD…"
      trust="Hanya QR bertanda tangan BPBD yang diterima. QR palsu otomatis ditolak."
      permission="Kamera hanya dipakai membaca QR resmi di posko. Tidak ada foto yang disimpan."
      state={!res ? 'idle' : res.ok ? 'success' : 'error'}
      onData={(data) => {
        const r = receive(data.trim());
        setRes(r);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType[r.ok ? 'Success' : 'Error']);
      }}>
      {res?.ok && (
        <ScanResultSheet {...res} primary={{ label: 'Lihat Update di Peta', Icon: Map, onPress: toMap }} secondary={{ label: 'Scan QR lain', onPress: again }}>
          {res.stats && <ResultStats {...res.stats} />}
        </ScanResultSheet>
      )}
      {res && !res.ok && (
        <RejectedSheet overline={res.overline} title={res.title} desc="Tidak ada data yang masuk ke peta kamu."
          note={{ title: 'Laporkan QR ini ke petugas posko', desc: 'Peta tetap pakai data resmi terakhir.' }}
          onRetry={again} secondary={{ label: 'Kembali ke Peta', onPress: toMap }} />
      )}
    </ScanCamera>
  );
}
