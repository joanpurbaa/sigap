// Self-check for src/features/clock.ts. Run: node scripts/check-clock.ts
import assert from 'node:assert/strict';

import { clock } from '../src/features/clock.ts';

const at = (tz: string, iso: string, withDate = true) => {
  process.env.TZ = tz;
  return clock(iso, withDate);
};

assert.equal(at('Asia/Jakarta', '2026-12-23T00:15:00Z'), '23 Des, 07.15'); // WIB, UTC+7
assert.equal(at('Asia/Makassar', '2026-12-23T00:15:00Z'), '23 Des, 08.15'); // WITA, UTC+8
assert.equal(at('Asia/Jakarta', '2026-12-31T17:30:00Z'), '1 Jan, 00.30'); // crosses year in local time
assert.equal(at('Asia/Jakarta', '2026-12-23T00:15:00Z', false), '07.15');
console.log('clock OK · WIB 07.15 · WITA 08.15 · new year 1 Jan 00.30');
