import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { parseTraderUrl } from '../src/app/[locale]/dashboard/add_task/_lib/trader-url.ts'
import { isBitgetCookieProbeUnavailable, mapCookieExchangeToPlatform, prepareManualCookieUpload } from '../src/lib/cookie-platform.ts'

test('Bitget homepage URL and project IDs retain their string precision', () => {
  const id = '18446744073709551001'
  assert.equal(parseTraderUrl(id, 'bitget'), id)
  assert.equal(parseTraderUrl(`https://www.bitget.com/zh-CN/copy-trading/futures-trader/${id}/current`, 'bitget'), id)
  assert.equal(parseTraderUrl(`https://bitget.com.invalid/copy-trading/futures-trader/${id}/current`, 'bitget'), null)
  assert.equal(parseTraderUrl(`${id}-7`, 'bitget'), null)
})

test('manual Bitget upload forwards the full cURL regardless of the Cookie option', () => {
  assert.equal(mapCookieExchangeToPlatform(4), 'bitget')
  for (const option of ["-H 'Cookie: fixture=value'", "-H 'cookie: fixture=value'", "-b 'fixture=value'"]) {
    const raw = `curl https://www.bitget.com -H 'User-Agent: fixture' ${option}`
    assert.equal(prepareManualCookieUpload('4', raw), raw)
  }

  const legacy = "curl https://www.binance.com -H 'Cookie: fixture=value'"
  assert.equal(prepareManualCookieUpload('2', legacy), 'fixture=value')
  assert.equal(prepareManualCookieUpload('1', legacy), 'fixture=value')
})

test('all locales identify platform 13 and its homepage role', () => {
  for (const locale of ['zh', 'zh-TW', 'en', 'ja', 'ko']) {
    const messages = JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), 'utf8'))
    const name = messages.DashboardCookieTask.traderType.bitget
    assert.equal(messages.DashboardTaskDetail.params.platforms['13'], 'Bitget')
    assert.equal(messages.DashboardTaskDetail.params.roleTypes.bitgetHome, name.home)
    assert.equal(messages.DashboardTaskList.roleType.bitgetHome, name.home)
    assert.equal(name.source, `Bitget · ${name.home}`)
  }
})

test('an inconclusive Bitget probe is distinct from an expired Cookie', () => {
  assert.equal(isBitgetCookieProbeUnavailable(4, 'probe_failed'), true)
  assert.equal(isBitgetCookieProbeUnavailable('4', 'expired'), false)
  assert.equal(isBitgetCookieProbeUnavailable(4, 'valid'), false)
  assert.equal(isBitgetCookieProbeUnavailable(2, 'probe_failed'), false)
})
