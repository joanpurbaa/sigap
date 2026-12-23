import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { KeyRound, Tent } from 'lucide-react-native';
import { useState } from 'react';

import { ScanCamera } from '@/components/scan/scan-camera';
import { RejectedSheet, ResultNote, ScanResultSheet } from '@/components/scan/scan-result-sheet';
import { acceptCertificate, type CertReject } from '@/data/officer';
import { clock } from '@/features/clock';

const WHY: Record<CertReject, { overline?: string; title?: string; note: { title: string; desc: string } }> = {
  signature: { note: { title: 'Jangan dipakai', desc: 'Minta QR baru langsung dari admin BPBD.' } },
  format: { overline: 'Ditolak · bukan sertifikat', title: 'Ini bukan sertifikat petugas', note: { title: 'Scan QR di layar admin', desc: 'QR muncul setelah admin menandatangani kuncimu.' } },
  other: { overline: 'Ditolak · beda HP', title: 'Sertifikat untuk HP lain', note: { title: 'Cocokkan kode HP', desc: 'Minta admin scan ulang QR di HP ini.' } },
  expired: { overline: 'Ditolak · masa berlaku habis', title: 'Sertifikat sudah habis', note: { title: 'Minta sertifikat baru', desc: 'Kalau baru dibuat, cek jam dan tanggal HP ini.' } },
  early: { overline: 'Ditolak · belum berlaku', title: 'Jam HP tidak cocok', note: { title: 'Cek jam dan tanggal HP ini', desc: 'Lalu scan ulang QR yang sama.' } },
  revoked: { overline: 'Ditolak · kunci dicabut', title: 'Kunci HP ini dicabut BPBD', note: { title: 'Aktifkan dengan kunci baru', desc: 'Kembali, lalu tunjukkan QR baru ke admin.' } },
};

// 15 — Scan QR Balasan · 16 Mode petugas aktif · ditolak (pola 06)
export default function ScanCertificateScreen() {
  const [res, setRes] = useState<ReturnType<typeof acceptCertificate>>();
  const toMap = () => router.dismissTo('/');

  return (
    <ScanCamera title="Scan QR Balasan" heading="Arahkan ke layar admin" sub="Tanpa sinyal. Tanpa PIN atau password." hint="Mencari sertifikat petugas…"
      trust="Hanya sertifikat dari BPBD untuk HP ini yang diterima. Yang lain ditolak."
      permission="Kamera dipakai membaca sertifikat di layar admin. Tidak ada foto yang disimpan."
      state={!res ? 'idle' : res.ok ? 'success' : 'error'}
      onData={(data) => {
        const r = acceptCertificate(data);
        setRes(r);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType[r.ok ? 'Success' : 'Error']);
      }}>
      {res?.ok && (
        <ScanResultSheet ok overline={`Terverifikasi · ${res.cert.iss}`} title="Mode petugas aktif" desc={`${res.cert.name} · ${res.cert.post.name}`}
          primary={{ label: 'Buka Posko Saya', Icon: Tent, onPress: () => { router.dismissTo('/'); router.push('/petugas'); } }}
          secondary={{ label: 'Kembali ke Peta', onPress: toMap }}>
          <ResultNote Icon={KeyRound} title={`Berlaku sampai ${clock(new Date(res.cert.exp).toISOString(), true)}`} desc="HP ini langsung dikenali, tanpa PIN." />
        </ScanResultSheet>
      )}
      {res && !res.ok && (
        <RejectedSheet {...WHY[res.reason]} desc="Mode petugas tidak berubah." onRetry={() => setRes(undefined)} secondary={{ label: 'Kembali ke Peta', onPress: toMap }} />
      )}
    </ScanCamera>
  );
}
