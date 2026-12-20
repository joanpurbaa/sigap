// Self-check for src/features/family-crypto.ts. Run: node scripts/check-family-crypto.ts
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

import { checkProof, expired, groupHash, joinProof, open, openInvite, otpFrom, seal, sealInvite } from '../src/features/family-crypto.ts';

const key = randomBytes(32).toString('hex');
const other = randomBytes(32).toString('hex');
const now = Date.now();

const e = seal(key, 'Ibu di Masjid Raya, aman. Jangan lewat Jembatan Palu IV ya.', randomBytes(24), 'm1', now);
assert.equal(open(key, e), 'Ibu di Masjid Raya, aman. Jangan lewat Jembatan Palu IV ya.');
assert.equal(open(other, e), null, 'relay without groupKey cannot read');
assert.equal(open(key, { ...e, ciphertext: e.ciphertext.replace(/^./, (c) => (c === 'A' ? 'B' : 'A')) }), null, 'tamper detected');
assert.equal(e.groupHash, groupHash(key));
assert.ok(JSON.stringify({ t: 'env', e }).length < 500 + 300, 'envelope stays small');
assert.ok(!expired(e, now) && expired({ ...e, hopCount: 8 }, now) && expired(e, now + 25 * 3600_000));

assert.match(otpFrom(randomBytes(4)), /^\d{6}$/);
assert.ok(checkProof('482913', 'n1', joinProof('482913', 'n1')));
assert.ok(!checkProof('482914', 'n1', joinProof('482913', 'n1')));
const box = sealInvite('482913', 'n1', randomBytes(24), '{"k":1}');
assert.equal(openInvite('482913', 'n1', box), '{"k":1}');
assert.equal(openInvite('000000', 'n1', box), null);
console.log('family-crypto OK');
