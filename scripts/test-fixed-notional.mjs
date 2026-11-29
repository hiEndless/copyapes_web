// Run with node --experimental-strip-types --test scripts/test-fixed-notional.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { createTaskLogFormatters } from '../src/app/[locale]/dashboard/task_list/task_detail/_lib/task-log-formatters.ts'
import { buildFixedNotionalPreview, isFixedNotionalFollow } from '../src/lib/follow-ratio.ts'

test('task details provide fixed amount labels in every locale', () => {
  for (const locale of ['zh', 'zh-TW', 'en', 'ja', 'ko']) {
    const messages = JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), 'utf8'))
    const { labels, values } = messages.DashboardTaskDetail.params

    for (const field of ['fixedOrderAmount', 'maxPositionAmount', 'fixedEstimate']) {
      assert.ok(labels[field], `${locale}: missing task detail label ${field}`)
    }
    assert.ok(values.fixedEstimateNoRemainder.includes('{count}'), locale)
    assert.ok(values.fixedEstimate.includes('{remainder}'), locale)
  }
})

test('shows cooldown and position limit reasons on existing skipped trade records', () => {
  const messages = JSON.parse(readFileSync(new URL('../messages/zh.json', import.meta.url), 'utf8'))
  const formatters = createTaskLogFormatters((key, values = {}) => {
    const message = key.split('.').reduce((part, field) => part[field], messages.DashboardTaskDetail)

    return message.replace(/\{(\w+)\}/g, (_, field) => values[field])
  })
  const item = {
    color: 'INFO',
    log_payload: { event_code: 'fixed_notional_cooldown', exchange: 'OKX', delta_pos: '0' }
  }

  assert.equal(formatters.formatTradeLogTitleMeta(item).resultTag, 'skipped')
  assert.equal(
    formatters.formatTradeLogDescription(item),
    '交易所：OKX\n交易量：0\n跳过原因：同一合约方向仍在 60 秒开加仓冷却期，本次未下单。'
  )
  const limit = { ...item, log_payload: { ...item.log_payload, event_code: 'fixed_notional_limit_reached' } }

  assert.equal(formatters.formatTradeLogTitleMeta(limit).resultTag, 'skipped')
  assert.equal(
    formatters.formatTradeLogDescription(limit),
    '交易所：OKX\n交易量：0\n跳过原因：本任务在该合约方向的名义仓位已达到或超过设定上限，本次未下单。'
  )
  const legacyZero = { ...item.log_payload, event_code: 'target_volume_rounded_to_zero' }
  for (const [event_code, explanation] of [
    ['fixed_notional_order_amount_below_minimum', '设定的单次开加仓金额'],
    ['fixed_notional_remaining_below_minimum', '该合约方向的剩余额度']
  ]) {
    const log_payload = { ...item.log_payload, event_code }

    assert.equal(formatters.formatTradeLogTitleMeta({ log_payload }).resultTag, 'skipped')
    assert.ok(formatters.formatTradeLogDescription({ log_payload }).includes(explanation))
  }
  for (const log_payload of [
    { ...legacyZero, diagnostics: { analyze_reason: 'fixed_notional_volume' } },
    { ...legacyZero, event_code: 'fixed_notional_below_minimum', reason: 'fixed_notional_below_minimum' }
  ]) {
    assert.equal(formatters.formatTradeLogTitleMeta({ log_payload }).resultTag, 'failed')
    assert.match(formatters.formatTradeLogDescription({ log_payload }), /交易精度限制/)
  }
  const success = { log_payload: { event_code: 'trade_execution_success', exchange: 'OKX', delta_pos: '6.14' } }

  assert.equal(formatters.formatTradeLogTitleMeta(success).resultTag, 'success')
  assert.equal(formatters.formatTradeLogDescription(success), '交易所：OKX\n交易量：6.14')
})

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
