import { useEffect } from 'react';

import { FamilyIntro } from '@/components/family/family-intro';
import { FamilyRoom } from '@/components/family/family-room';
import { useFamily } from '@/data/family';
import { ensureFamilyMesh } from '@/features/family-mesh';

// K1 (no group) or K5 (the one group). Max 1 group per phone, so there is no list.
export default function KeluargaTab() {
  const { group } = useFamily();
  useEffect(() => {
    if (group) ensureFamilyMesh();
  }, [group]);
  return group ? <FamilyRoom group={group} /> : <FamilyIntro />;
}
