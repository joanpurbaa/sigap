// Self-check for src/features/service-area.ts. Run: node scripts/check-service-area.ts
import assert from 'node:assert/strict';

import { clampToService, COVERAGE_CENTER, inServiceArea, SERVICE_BBOX } from '../src/features/service-area.ts';

const braga: [number, number] = [107.6098, -6.9147];
assert.deepEqual(SERVICE_BBOX, [107.24, -7.32, 107.95, -6.8]);
assert.ok(inServiceArea(braga), 'Braga is inside Kota Bandung');
assert.deepEqual(clampToService(braga), { at: braga, outside: false }, 'inside fix untouched');

for (const [name, p] of [['Palu', [119.87, -0.89]], ['Jakarta', [106.82, -6.2]], ['Makassar', [119.42, -5.14]]] as const) {
  assert.ok(!inServiceArea(p), `${name} is outside the service area`);
  assert.deepEqual(clampToService(p), { at: COVERAGE_CENTER, outside: true }, `${name} forced to city centre`);
}
console.log('service-area OK · Braga inside · Palu/Jakarta/Makassar -> centre');
