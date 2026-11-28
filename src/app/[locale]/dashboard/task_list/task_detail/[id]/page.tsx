'use client'

import * as React from 'react'

import { ArrowLeft } from 'lucide-react'
import { useTranslations } from 'next-intl'

import { useDashboardRouter as useRouter } from '@/hooks/use-dashboard-router'

import { isFixedNotionalFollow } from '@/lib/follow-ratio'
import { Button } from '@/components/ui/button'

import { TaskParametersCard } from '../_components/task-parameters-card'
import { TaskPositionSummaryCard } from '../_components/task-position-summary-card'
import { TaskLogSections } from '../_components/task-log-sections'
import { buildTaskParameterList } from '../_lib/task-parameters'
import {
  shouldShowSimulatedPositionWarning,
  shouldShowTaskPositionSummary
} from '../_lib/task-position-visibility'
import { useTaskDetail } from '../_hooks/use-task-detail'

export default function TaskDetailPage({ params }: { params: { id?: string; locale?: string } | Promise<{ id?: string; locale?: string }> }) {
  const router = useRouter()
  const t = useTranslations('DashboardTaskDetail')

  const unwrappedParams = React.use(params instanceof Promise ? params : Promise.resolve(params))
  const taskId = String(unwrappedParams?.id || (params as { id?: string })?.id || '')
  const locale = String(unwrappedParams?.locale || (params as { locale?: string })?.locale || 'zh')

  const { task, spiderData, tradeData, logMeta, handleTerminateTask } = useTaskDetail(taskId)

  const parameterList = React.useMemo(() => (task ? buildTaskParameterList(task, t) : []), [task, t])
  const isRunning = task?.status === 1
  const isReverseFollow = String(task?.posSide_set) === '2'
  const showPositionSummary = shouldShowTaskPositionSummary(task)
  const showSimulatedPositionWarning = shouldShowSimulatedPositionWarning(task)

  return (
    <div className='bg-muted/20 dark:bg-background flex h-full flex-col gap-6 overflow-y-auto p-4 lg:p-8'>
      <div className='flex items-center gap-4'>
        <Button variant='outline' size='icon' onClick={() => router.back()} className='h-8 w-8 rounded-full'>
          <ArrowLeft className='h-4 w-4' />
        </Button>
        <h2 className='text-lg font-semibold tracking-tight'>{t('page.title')}</h2>
      </div>

      <TaskParametersCard
        parameterList={parameterList}
        isRunning={Boolean(isRunning)}
        onTerminate={handleTerminateTask}
      />

      {showPositionSummary ? (
        <TaskPositionSummaryCard
          key={taskId}
          taskId={taskId}
          locale={locale}
          task={task}
          canCalibrate={Boolean(task && String(task.status) === '1' && (String(task.follow_type) === '3' || isFixedNotionalFollow(task)))}
          showSimulatedWarning={showSimulatedPositionWarning}
        />
      ) : null}

      <TaskLogSections
        spiderData={spiderData}
        tradeData={tradeData}
        logMeta={logMeta}
        isReverseFollow={isReverseFollow}
      />
    </div>
  )
}
