const test = require('node:test');
const assert = require('node:assert');
const { recommend, simulate } = require('./logic');
test('service and deployment models', () => {
  assert.equal(recommend({ customCode: false }).service, 'SaaS');
  const r = recommend({ customCode: true, control: 'high', sensitive: true, variable: true });
  assert.deepEqual([r.service, r.deployment], ['IaaS', 'Hybrid']);
});
test('auto-scaling stays within limits', () => {
  const s = simulate();
  assert.equal(s.hours.length, 24);
  assert.ok(s.hours.every(h => h.instances >= 2 && h.instances <= 20));
  assert.ok(s.savingPercent > 0);
});
