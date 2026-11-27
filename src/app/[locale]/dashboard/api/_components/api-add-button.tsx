'use client'

import { useState, useEffect } from 'react'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { PlusIcon } from 'lucide-react'

import { getIpList, validateApiAdd, addApi } from '@/api/apiadd'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { TOUR_ANCHORS, tourAnchor } from '@/features/tour/anchors'
import { tourSafeDialogProps } from '@/features/tour/dialog-guard'

import { ApiBindFormStep, type ApiFormData, type IpWhitelistState } from './api-bind-form-step'
import { ApiRiskDisclosureStep } from './api-risk-disclosure-step'

const INITIAL_FORM_DATA: ApiFormData = {
  exchange: 'okx',
  api_label: '',
  is_read_only: true,
  is_demo: false,
  api_key: '',
  api_secret: '',
  api_passphrase: ''
}

export function ApiAddButton({ onSuccess }: { onSuccess?: () => void }) {
  const t = useTranslations('DashboardApi')
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState<ApiFormData>(INITIAL_FORM_DATA)
  const [ipWhitelist, setIpWhitelist] = useState<IpWhitelistState>({ status: 'loading' })
  const [ipRequestVersion, setIpRequestVersion] = useState(0)

  useEffect(() => {
    if (!open || step !== 2) return

    let current = true

    getIpList()
      .then((res) => {
        if (!current) return

        if (res.code !== 0 || !Array.isArray(res.data)) {
          setIpWhitelist({ status: 'error' })

          return
        }

        const ips = [
          ...new Set(
            res.data
              .map((item) => (typeof item?.ip === 'string' ? item.ip.trim() : ''))
              .filter((ip) => ip && ip !== '127.0.0.1')
          )
        ]

        setIpWhitelist(ips.length > 0 ? { status: 'ready', ips } : { status: 'empty' })
      })
      .catch(() => {
        if (current) setIpWhitelist({ status: 'error' })
      })

    return () => {
      current = false
    }
  }, [open, step, ipRequestVersion])

  const handleRetryIp = () => {
    setIpWhitelist({ status: 'loading' })
    setIpRequestVersion((version) => version + 1)
  }

  const resetDialog = () => {
    setStep(1)
    setFormData(INITIAL_FORM_DATA)
    setLoading(false)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)

    if (!nextOpen) {
      resetDialog()
    }
  }

  const handleChange = (field: string, value: string | boolean) => {
    setFormData(prev => {
      if (field === 'exchange') return { ...prev, exchange: String(value), is_demo: false }
      if (field === 'is_demo') return { ...prev, is_demo: value === true, is_read_only: value === true ? false : prev.is_read_only }

      return { ...prev, [field]: value }
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.api_label.trim()) {
      toast.error(t('addButton.toasts.labelRequired'))

      return
    }

    setLoading(true)

    try {
      let platform = 1

      if (formData.exchange === 'binance') platform = 2
      else if (formData.exchange === 'gate') platform = 3
      else if (formData.exchange === 'bitget') platform = 4
      else if (formData.exchange === 'weex') platform = 5
      else if (formData.exchange === 'htx') platform = 6

      const payload = {
        platform,
        flag: formData.is_demo && [1, 3].includes(platform) ? 1 : 0,
        is_readonly: formData.is_read_only,
        api_name: formData.api_label.trim(),
        api_key: formData.api_key,
        secret_key: formData.api_secret,
        passPhrase: formData.api_passphrase
      }

      const validateRes = await validateApiAdd(payload)

      if (validateRes.code !== 0) {
        toast.error(validateRes.error || 'Request failed')

        return
      }

      const addRes = await addApi(payload)

      if (addRes.code !== 0) {
        toast.error(addRes.error || 'Request failed')

        return
      }

      toast.success(t('addButton.toasts.addSuccess'))
      setOpen(false)
      resetDialog()
      onSuccess?.()
    } catch (error) {
      console.error('添加失败:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size='sm' className='gap-1.5' {...tourAnchor(TOUR_ANCHORS.apiAddButton)}>
          <PlusIcon className='size-4' />
          {t('addButton.label')}
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className={cn(
          'flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 shadow-none sm:max-w-2xl'
        )}
        {...tourSafeDialogProps}
      >
        {step === 1 ? (
          <ApiRiskDisclosureStep onNext={() => {
            setIpWhitelist({ status: 'loading' })
            setStep(2)
          }} />
        ) : (
          <ApiBindFormStep
            formData={formData}
            ipWhitelist={ipWhitelist}
            loading={loading}
            onRetryIp={handleRetryIp}
            onBack={() => setStep(1)}
            onChange={handleChange}
            onSubmit={handleSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
