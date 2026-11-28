// Run with node --experimental-strip-types --test scripts/test-fixed-notional.mjs.
import assert from 'node:assert/strict'
import test from 'node:test'

import { buildFixedNotionalPreview, isFixedNotionalFollow } from '../src/lib/follow-ratio.ts'

test('keeps count and remainder exact across the Decimal(18,8) range', () => {
  assert.deepEqual(buildFixedNotionalPreview('100', '350'), { count: '3', remainder: '50' })
  assert.deepEqual(buildFixedNotionalPreview('0.1', '0.3'), { count: '3', remainder: '0' })
  assert.deepEqual(buildFixedNotionalPreview('0.00000001', '9999999999.99999999'), {
    count: '999999999999999999', remainder: '0'
  })
  for (const invalid of ['0', 'NaN', '1e-3', '2\n', '0.000000001', '-1', '10000000000', 1]) {
    assert.equal(buildFixedNotionalPreview(invalid, '500'), null)
  }
  assert.equal(buildFixedNotionalPreview('100', '99.99999999'), null)
})

test('distinguishes historical type 1 tasks from fixed amount tasks', () => {
  assert.equal(isFixedNotionalFollow({ follow_type: 1, investment: '100' }), false)
  const fields = { fixed_order_notional: '100.00000000', max_position_notional: '350.00000000' }
  assert.equal(isFixedNotionalFollow({ follow_type: 1, ...fields }), true)
  assert.equal(isFixedNotionalFollow({ follow_type: 2, ...fields }), false)
  assert.equal(isFixedNotionalFollow({ follow_type: 3, ...fields }), false)
})
