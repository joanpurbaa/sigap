import { router } from 'expo-router';
import { QrCode, ScanLine, Signature } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { InfoBox } from '@/components/ui/info-box';
import { PageHeader } from '@/components/ui/page-header';
import { Screen } from '@/components/ui/screen';
import { SegmentedStatus } from '@/components/ui/segmented';
import { Stepper } from '@/components/ui/stepper';
import { Colors, IconSize, Spacing } from '@/constants/theme';
import { submitUpdate, useOfficer } from '@/data/officer';
import { useAppState } from '@/data/store';
import type { Point } from '@/data/types';
import { MAX_NOTE } from '@/features/officer-wire';
import { clock } from '@/features/clock';

// 10 — Posko Saya (petugas): status + headcount + note of the posko named in the certificate
export default function MyPostScreen() {
  const { cert } = useOfficer();
  const { points } = useAppState();
  if (!cert) return null;
  const post = points.find((p) => p.id === cert.post.id);
  const head = <PageHeader title={cert.post.name} subtitle={`${cert.name} · kunci petugas aktif s.d. ${clock(new Date(cert.exp).toISOString(), true)}`} />;
  const toMap = <Button label="Lihat peta warga" variant="text" onPress={() => router.dismissTo('/')} />;

  if (!post) {
    return (
      <Screen gap={Spacing.xxl} footer={<Button label="Scan QR Update" Icon={ScanLine} onPress={() => router.push('/scan')} />}>
        {head}
        <InfoBox boxed Icon={QrCode} text="Data posko ini belum ada di HP kamu. Scan QR update BPBD dulu, lalu statusnya bisa diubah di sini." />
        {toMap}
      </Screen>
    );
  }
  return <PostForm key={post.updatedAt} post={post} head={head} toMap={toMap} />; // new data for this posko = fresh form
}

function PostForm({ post, head, toMap }: { post: Point; head: React.ReactNode; toMap: React.ReactNode }) {
  const [status, setStatus] = useState(post.status);
  const [filled, setFilled] = useState(post.cap?.[0] ?? 0);
  const [note, setNote] = useState((post.note ?? '').slice(0, MAX_NOTE));
  const total = post.cap?.[1];

  const send = () => {
    const at = submitUpdate({ kind: 'status', id: post.id, status, filled: total === undefined ? undefined : filled, note: note.trim() });
    if (at) router.navigate({ pathname: '/petugas/qr', params: { at } });
    else Alert.alert('Update belum tersimpan', 'Cek jam HP ini dan masa berlaku kunci petugas, lalu coba lagi.');
  };
  return (
    <Screen gap={Spacing.xxl} footer={
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <QrCode size={IconSize.inline} color={Colors.text2} />
          <AppText variant="caption" color={Colors.text2}>Tanpa sinyal: warga terima lewat scan QR</AppText>
        </View>
        <Button label="Tandatangani & Buat QR" Icon={Signature} onPress={send} />
      </View>
    }>
      {head}
      <SegmentedStatus label="Status sekarang" value={status} onChange={setStatus} />
      {total !== undefined && (
        <Stepper label="Orang di posko" value={filled} onChange={setFilled}
          note={filled > total ? `dari ${total} orang · lebih ${filled - total} orang` : `dari ${total} orang · sisa ${total - filled} tempat`} />
      )}
      <View style={{ gap: 6 }}>
        <FormField label="Catatan untuk warga" value={note} onChangeText={setNote} maxLength={MAX_NOTE} multiline placeholder="Contoh: air bersih datang pukul 16.00" />
        <AppText variant="caption" color={Colors.text2} style={{ textAlign: 'right' }}>{note.length} / {MAX_NOTE} karakter</AppText>
      </View>
      {toMap}
    </Screen>
  );
}
