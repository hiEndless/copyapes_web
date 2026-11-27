'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'

import { useTranslations } from 'next-intl'

import {
  calibrateEquityPosition,
  getEquityCalibrationPositions,
  type EquityCalibrationPosition,
  type EquityCalibrationRequest
} from '@/api/task'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const quantityPattern = '[0-9]{1,18}(\\.[0-9]{1,8})?'
const validQuantity = new RegExp(`^${quantityPattern}$`)

export function calibrationPositionKey(position: EquityCalibrationPosition) {
  return `${position.symbol}|${position.margin_mode}|${position.position_side}`
}

export function useTaskEquityCalibration(taskId: string, enabled: boolean, onSaved: () => void) {
  const [positions, setPositions] = useState<EquityCalibrationPosition[]>([])
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<'saved' | 'failed' | 'conflict' | null>(null)
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'loadFailed' | 'unavailable'>('loading')
  const [reload, setReload] = useState(0)
  const submitting = useRef(false)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true

    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    if (!enabled) return

    const controller = new AbortController()

    void getEquityCalibrationPositions(taskId, controller.signal).then(result => {
      if (controller.signal.aborted) return

      if (result.code === 0) {
        setPositions(result.data?.positions ?? [])
        setLoadState('ready')
      } else {
        setLoadState((result.detail as unknown) === 'calibration_disabled' ? 'unavailable' : 'loadFailed')
      }
    })

    return () => controller.abort()
  }, [taskId, enabled, reload])

  function reloadPositions() {
    setFeedback(null)
    setLoadState('loading')
    setReload(value => value + 1)
  }

  async function save(body: EquityCalibrationRequest) {
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setFeedback(null)

    try {
      const result = await calibrateEquityPosition(taskId, body)

      if (result.code === 0 && result.data) onSaved()
      if (!mounted.current) return

      if (result.code === 0 && result.data) {
        const saved = result.data
        const key = calibrationPositionKey(body)

        setPositions(previous => previous.flatMap(position => {
          if (calibrationPositionKey(position) !== key) return [position]

          return Number(saved.quantity) === 0 ? [] : [{ ...position, quantity: saved.quantity, revision: saved.revision }]
        }))
        setFeedback('saved')
      } else if ((result.detail as unknown) === 'position_version_conflict') {
        reloadPositions()
        setFeedback('conflict')
      } else {
        setFeedback('failed')
      }
    } finally {
      submitting.current = false
      if (mounted.current) setBusy(false)
    }
  }

  return { positions, busy, feedback, loadState, reloadPositions, save }
}

export function TaskEquityCalibration({
  position, unit, disabled, onSave
}: {
  position: EquityCalibrationPosition
  unit?: string
  disabled: boolean
  onSave: (body: EquityCalibrationRequest) => Promise<void>
}) {
  const t = useTranslations('DashboardTaskDetail.calibration')
  const [quantity, setQuantity] = useState(position.quantity)
  const pending = useRef<EquityCalibrationRequest | null>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled || quantity === position.quantity || !validQuantity.test(quantity)) return

    const body = pending.current ?? {
      ...position, quantity, reason: 'ledger_correction', request_id: crypto.randomUUID()
    }

    pending.current = body
    void onSave(body)
  }

  return (
    <form onSubmit={submit} className='flex items-center justify-end gap-2'>
      <Input
        aria-label={`${position.symbol} · ${t(position.position_side)} · ${t(position.margin_mode)} · ${t('quantity')}`}
        className='h-8 w-24 text-right font-mono tabular-nums'
        inputMode='decimal'
        pattern={quantityPattern}
        value={quantity}
        disabled={disabled}
        required
        onChange={event => {
          pending.current = null
          setQuantity(event.target.value)
        }}
      />
      {unit ? <span className='text-xs'>{unit}</span> : null}
      <Button type='submit' size='sm' disabled={disabled || quantity === position.quantity || !validQuantity.test(quantity)}>
        {t('save')}
      </Button>
    </form>
  )
}
