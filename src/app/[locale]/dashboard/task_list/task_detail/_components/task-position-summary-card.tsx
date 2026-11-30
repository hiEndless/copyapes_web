'use client'

import * as React from 'react'

import { ChevronDown, Info, Layers3, RefreshCw, SlidersHorizontal } from 'lucide-react'
import { useTranslations } from 'next-intl'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

import type { TaskPositionItem } from '../_lib/types'
import {
  formatMgnModeLabel,
  formatPosSideLabel,
  formatLeaderPositionAmountWithUnit,
  formatPositionAmountWithUnit,
  formatPositionSymbol,
  formatSnapshotTime,
  getMgnModeTagClass,
  getPositionSideTagClass
} from '../_lib/position-display'
import { buildFollowRatioFromTask } from '@/lib/follow-ratio'
import { useTaskPositionSummary } from '../_hooks/use-task-position-summary'
import { calibrationPositionKey, TaskEquityCalibration, useTaskEquityCalibration } from './task-equity-calibration'

type TaskPositionSummaryCardProps = {
  taskId: string
  locale: string
  task?: Record<string, unknown> | null
  canCalibrate?: boolean
  showSimulatedWarning?: boolean
}

type PositionTableProps = {
  positions: TaskPositionItem[]
  showLeaderColumn?: boolean
  emptyText?: string
  traderPlatform?: number | string | null
  reverseFollow?: boolean
  calibration?: ReturnType<typeof useTaskEquityCalibration>
}

const tableShellClass = 'overflow-hidden rounded-xl border border-border/60 bg-background/80'

function PositionSkeleton({ showLeaderColumn = true }: { showLeaderColumn?: boolean }) {
  return (
    <div className={cn(tableShellClass, 'space-y-2 p-3')}>
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className='bg-muted/40 flex items-center gap-3 rounded-lg px-3 py-3'>
          <div className='bg-muted h-4 w-36 animate-pulse rounded' />
          <div className='bg-muted h-5 w-8 animate-pulse rounded' />
          <div className='ml-auto flex items-center gap-6'>
            {showLeaderColumn ? <div className='bg-muted h-4 w-16 animate-pulse rounded' /> : null}
            <div className='bg-muted h-4 w-16 animate-pulse rounded' />
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className={cn(tableShellClass, 'flex flex-col items-center justify-center gap-2 py-12')}>
      <div className='bg-muted/60 flex h-10 w-10 items-center justify-center rounded-full'>
        <Layers3 className='text-muted-foreground h-4 w-4' />
      </div>
      <p className='text-muted-foreground text-sm'>{text}</p>
    </div>
  )
}

function PositionTable({
  positions,
  showLeaderColumn = true,
  emptyText,
  traderPlatform,
  reverseFollow = false,
  calibration
}: PositionTableProps) {
  const t = useTranslations('DashboardTaskDetail')

  if (positions.length === 0) {
    return <EmptyState text={emptyText || t('positions.empty')} />
  }

  return (
    <div className={tableShellClass}>
      <Table>
        <TableHeader>
          <TableRow className='bg-muted/30 hover:bg-muted/30'>
            <TableHead className='h-9 px-4 text-xs font-medium text-muted-foreground'>
              {t('positions.symbol')}
            </TableHead>
            {showLeaderColumn ? (
              <TableHead className='h-9 px-4 text-right'>
                <span className='inline-flex items-center justify-end gap-1.5 rounded-full bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400'>
                  <span className='h-1.5 w-1.5 rounded-full bg-blue-500' />
                  {t('positions.leader')}
                </span>
              </TableHead>
            ) : null}
            <TableHead className='h-9 px-4 text-right'>
              <span className='inline-flex items-center justify-end gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400'>
                <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                {t('positions.follow')}
              </span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {positions.map((item, index) => {
            const sideLabel = formatPosSideLabel(item.posSide, item.side, t)
            const sideTagClass = getPositionSideTagClass(item.posSide, item.side)
            const followSide = String(item.follow_position?.posSide ?? '')
            const followSideLabel = formatPosSideLabel(followSide, undefined, t)
            const mgnModeLabel = formatMgnModeLabel(item.mgnMode, t)
            const symbolLabel = formatPositionSymbol(item)
            const ledgerKey = String(item.follow_position?.position_key ?? '').split('|').slice(1).join('|')
            const editablePosition = calibration?.positions.find(position => calibrationPositionKey(position) === ledgerKey)

            return (
              <TableRow
                key={`${item.instId}-${item.mgnMode}-${item.posSide}-${item.side}-${index}`}
                className='border-border/50 hover:bg-muted/20'
              >
                <TableCell className='px-4 py-3'>
                  <div className='flex items-center gap-2'>
                    <span className='text-sm font-semibold tracking-tight'>{symbolLabel}</span>
                    {sideLabel !== '-' ? (
                      <span className={cn(sideTagClass, 'px-1.5 py-0 text-[10px] leading-5')}>{sideLabel}</span>
                    ) : null}
                    {mgnModeLabel ? (
                      <span className={cn(getMgnModeTagClass(), 'px-1.5 py-0 text-[10px] leading-5')}>
                        {mgnModeLabel}
                      </span>
                    ) : null}
                  </div>
                </TableCell>
                {showLeaderColumn ? (
                  <TableCell className='bg-blue-500/[0.03] px-4 py-3 text-right dark:bg-blue-500/[0.06]'>
                    <span className='font-mono text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-400'>
                      {formatLeaderPositionAmountWithUnit(item, traderPlatform)}
                    </span>
                  </TableCell>
                ) : null}
                <TableCell className='bg-emerald-500/[0.03] px-4 py-3 text-right dark:bg-emerald-500/[0.06]'>
                  <div className='flex items-center justify-end gap-2'>
                    {reverseFollow && followSideLabel !== '-' ? (
                      <span className={cn(getPositionSideTagClass(followSide), 'px-1.5 py-0 text-[10px] leading-5')}>
                        {followSideLabel}
                      </span>
                    ) : null}
                    {calibration && editablePosition ? (
                      <TaskEquityCalibration
                        key={`${ledgerKey}|${editablePosition.revision}`}
                        position={editablePosition}
                        unit={item.follow_pos_unit}
                        disabled={calibration.busy}
                        onSave={calibration.save}
                      />
                    ) : (
                      <span className='font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400'>
                        {formatPositionAmountWithUnit(item.follow_pos, item.follow_pos_unit)}
                      </span>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

export function TaskPositionSummaryCard({
  taskId,
  locale,
  task,
  canCalibrate = false,
  showSimulatedWarning = false
}: TaskPositionSummaryCardProps) {
  const t = useTranslations('DashboardTaskDetail')
  const { summary, loading, refreshing, refresh } = useTaskPositionSummary({ taskId })
  const [followOnlyOpen, setFollowOnlyOpen] = React.useState(false)
  const [editing, setEditing] = React.useState(false)
  const calibrationActive = canCalibrate && editing
  const calibration = useTaskEquityCalibration(taskId, calibrationActive, refresh)
  const editableCalibration = calibrationActive && calibration.loadState === 'ready' ? calibration : undefined
  const followRatioPreview = React.useMemo(() => buildFollowRatioFromTask(task), [task])

  const positions = summary?.positions ?? []
  const followOnlyPositions = summary?.follow_only_positions ?? []
  const snapshotTime = formatSnapshotTime(summary?.leader_snapshot_saved_at_ms, locale)
  const traderPlatform = task?.trader_platform as number | string | undefined
  const bitgetBalance = String(traderPlatform) === '13' ? positions[0]?.leader_position?.balance : undefined

  return (
    <section className='space-y-2'>
      <div className='flex items-center justify-between gap-3 px-1'>
        <div className='text-muted-foreground flex min-w-0 flex-wrap items-center gap-2 text-xs'>
          <span className='truncate'>{t('positions.snapshot', { time: snapshotTime || '-' })}</span>
          {!loading && positions.length > 0 ? (
            <span className='text-foreground/70'>· {t('positions.positionCount', { count: positions.length })}</span>
          ) : null}
          {typeof bitgetBalance === 'string' || typeof bitgetBalance === 'number' ? (
            <span className='text-foreground/70'>· {t('positions.bitgetBalance', { balance: bitgetBalance })}</span>
          ) : null}
          {followRatioPreview?.ready ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span
                  className={cn(
                    'text-foreground/70 cursor-default',
                    followRatioPreview.lowRatioWarning && 'text-amber-600 dark:text-amber-400'
                  )}
                >
                  · {t('positions.openRatio', { ratio: followRatioPreview.ratioPercent.toFixed(2) })}
                </span>
              </TooltipTrigger>
              <TooltipContent className='max-w-xs'>{followRatioPreview.formula}</TooltipContent>
            </Tooltip>
          ) : null}
          {summary?.leader_snapshot_found === false ? (
            <Badge
              variant='outline'
              className='h-5 border-amber-300/80 px-1.5 text-[10px] text-amber-700 dark:border-amber-700 dark:text-amber-300'
            >
              {t('positions.snapshotMissing')}
            </Badge>
          ) : null}
        </div>

        <TooltipProvider>
          <div className='flex shrink-0 items-center gap-0.5'>
            {canCalibrate && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type='button'
                    variant={calibrationActive ? 'secondary' : 'ghost'}
                    size='icon'
                    className='h-7 w-7'
                    aria-label={t('positions.calibrate')}
                    aria-pressed={calibrationActive}
                    disabled={loading || calibration.busy}
                    onClick={() => {
                      if (!calibrationActive) calibration.reloadPositions()
                      setEditing(!calibrationActive)
                    }}
                  >
                    <SlidersHorizontal className='h-3.5 w-3.5' />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('positions.calibrate')}</TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant='ghost'
                  size='icon'
                  className='h-7 w-7'
                  onClick={() => {
                    refresh()
                    if (calibrationActive) calibration.reloadPositions()
                  }}
                  disabled={loading || refreshing || calibration.busy}
                  aria-label={t('positions.refresh')}
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('positions.refreshPositions')}</TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
      </div>

      {calibrationActive && (
        <div className='space-y-1 px-1 text-xs text-muted-foreground'>
          {editableCalibration && editableCalibration.positions.length > 0 && <p>{t('calibration.note')}</p>}
          {calibration.feedback && <p role='status'>{t(`calibration.${calibration.feedback}`)}</p>}
          {calibration.loadState !== 'ready' ? (
            <div className='flex items-center gap-2'>
              <p role='status'>{t(`calibration.${calibration.loadState}`)}</p>
              {calibration.loadState === 'loadFailed' && (
                <Button type='button' size='sm' variant='outline' onClick={calibration.reloadPositions}>
                  {t('calibration.retry')}
                </Button>
              )}
            </div>
          ) : calibration.positions.length === 0 && <p>{t('calibration.empty')}</p>}
        </div>
      )}

      {showSimulatedWarning ? (
        <div className='flex items-start gap-2 rounded-lg border border-blue-200/70 bg-blue-50/70 px-3 py-2 text-xs leading-relaxed text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/25 dark:text-blue-200'>
          <Info className='mt-0.5 h-3.5 w-3.5 shrink-0' />
          <span>{t('positions.simulatedWarning')}</span>
        </div>
      ) : null}

      {loading ? (
        <PositionSkeleton />
      ) : (
        <>
          <PositionTable
            positions={positions}
            traderPlatform={traderPlatform}
            reverseFollow={String(task?.posSide_set) === '2'}
            calibration={editableCalibration}
          />

          {followOnlyPositions.length > 0 ? (
            <Collapsible open={followOnlyOpen} onOpenChange={setFollowOnlyOpen} className='pt-1'>
              <CollapsibleTrigger asChild>
                <button
                  type='button'
                  className='flex w-full items-center justify-between rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-left text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100/80 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 dark:hover:bg-amber-950/50'
                >
                  <span className='flex items-center gap-2'>
                    {t('positions.followOnly')}
                    <Badge
                      variant='secondary'
                      className='h-4 bg-amber-200/80 px-1.5 text-[10px] text-amber-900 dark:bg-amber-900/60 dark:text-amber-100'
                    >
                      {followOnlyPositions.length}
                    </Badge>
                  </span>
                  <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', followOnlyOpen && 'rotate-180')} />
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent className='mt-2'>
                <PositionTable
                  positions={followOnlyPositions}
                  showLeaderColumn={false}
                  emptyText={t('positions.emptyAbnormal')}
                  traderPlatform={traderPlatform}
                  calibration={editableCalibration}
                />
              </CollapsibleContent>
            </Collapsible>
          ) : null}
        </>
      )}
    </section>
  )
}
