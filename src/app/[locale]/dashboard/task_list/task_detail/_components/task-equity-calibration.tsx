'use client'

import { useEffect, useRef, useState } from 'react'

import { useTranslations } from 'next-intl'

import {
  calibrateEquityPosition,
  getEquityCalibrationPositions,
  type EquityCalibrationPosition,
  type EquityCalibrationRequest
} from '@/api/task'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Draft = { position: EquityCalibrationPosition; quantity: string; reason: EquityCalibrationRequest['reason'] }

export function TaskEquityCalibration({ taskId }: { taskId: string }) {
  const t = useTranslations('DashboardTaskDetail.calibration')
  const [positions, setPositions] = useState<EquityCalibrationPosition[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<'saved' | 'failed' | 'conflict' | null>(null)
  const [reload, setReload] = useState(0)
  const pending = useRef<EquityCalibrationRequest | null>(null)
  const submitting = useRef(false)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true

    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    void getEquityCalibrationPositions(taskId, controller.signal).then(result => {
      if (!controller.signal.aborted && result.code === 0) setPositions(result.data?.positions ?? [])
    })

    return () => controller.abort()
  }, [taskId, reload])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft || submitting.current || !/^[0-9]{1,18}(\.[0-9]{1,8})?$/.test(draft.quantity)) return

    const body = pending.current ?? {
      ...draft.position, quantity: draft.quantity, reason: draft.reason, request_id: crypto.randomUUID()
    }

    pending.current = body
    submitting.current = true
    setBusy(true)
    setFeedback(null)

    try {
      const result = await calibrateEquityPosition(taskId, body)

      if (!mounted.current) return

      if (result.code === 0 && result.data) {
        const saved = result.data

        setPositions(previous => previous.flatMap(position => (
          position === draft.position
            ? Number(saved.quantity) === 0 ? [] : [{ ...position, quantity: saved.quantity, revision: saved.revision }]
            : [position]
        )))
        pending.current = null
        setDraft(null)
        setFeedback('saved')
        setReload(value => value + 1)
      } else if ((result.detail as unknown) === 'position_version_conflict') {
        pending.current = null
        setDraft(null)
        setFeedback('conflict')
        setReload(value => value + 1)
      } else {
        setFeedback('failed')
      }
    } finally {
      submitting.current = false
      if (mounted.current) setBusy(false)
    }
  }

  function edit(next: Draft | null) {
    pending.current = null
    setFeedback(null)
    setDraft(next)
  }

  if (!positions.length && !feedback) return null

  return (
    <section className='rounded-xl border bg-card p-4' aria-label={t('title')}>
      <h3 className='text-sm font-semibold'>{t('title')}</h3>
      <ul className='mt-3 space-y-2'>
        {positions.map(position => (
          <li key={`${position.symbol}:${position.position_side}:${position.margin_mode}`} className='flex flex-wrap items-center justify-between gap-2'>
            <span className='text-sm tabular-nums'>
              {position.symbol} · {t(position.position_side)} · {t(position.margin_mode)} · {position.quantity}
            </span>
            <Button type='button' size='sm' variant='outline' disabled={busy} onClick={() => edit({
              position, quantity: position.quantity, reason: 'manual_exchange_adjustment'
            })}>{t('edit')}</Button>
          </li>
        ))}
      </ul>
      {draft && (
        <form onSubmit={submit} className='mt-4 space-y-3'>
          <p className='text-sm text-muted-foreground'>{draft.position.symbol} · {t(draft.position.position_side)} · {t('note')}</p>
          <label className='block space-y-1 text-sm'>
            <span>{t('quantity')}</span>
            <Input inputMode='decimal' pattern='[0-9]{1,18}(\.[0-9]{1,8})?' required
              value={draft.quantity} disabled={busy}
              onChange={event => edit({ ...draft, quantity: event.target.value })} />
          </label>
          <label className='block space-y-1 text-sm'>
            <span>{t('reason')}</span>
            <select className='block rounded-md border bg-background p-2' value={draft.reason} disabled={busy}
              onChange={event => edit({ ...draft, reason: event.target.value as Draft['reason'] })}>
              <option value='manual_exchange_adjustment'>{t('manual_exchange_adjustment')}</option>
              <option value='ledger_correction'>{t('ledger_correction')}</option>
            </select>
          </label>
          <div className='flex gap-2'>
            <Button type='submit' size='sm' disabled={busy}>{t('save')}</Button>
            <Button type='button' size='sm' variant='ghost' disabled={busy} onClick={() => edit(null)}>{t('cancel')}</Button>
          </div>
        </form>
      )}
      {feedback && <p role='status' className='mt-3 text-sm'>{t(feedback)}</p>}
    </section>
  )
}
