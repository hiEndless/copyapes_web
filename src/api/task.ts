import { request } from './request';
import { normalizeGrabLeaderId } from '../lib/grab-leader-identity'

// 获取可用的跟单 API 列表
export function getApiOptions() {
  return request('/apiadd/', {
    method: 'GET',
  });
}

// 获取预估本金
export const getTraderBalance = (params: {
  trader_platform: string | number
  uniqueName: string
  role_type?: string | number
}) => {
  return request<number | string>('/api/trader_balance/', {
    method: 'POST',
    body: params,
    silent: true // 防止内部 toast 弹出
  })
}

// 获取交易员平台名称
export function getCurlName(data: { curl_id: string }) {
  return request('/curlname/', {
    method: 'POST',
    body: data,
  });
}

// 获取API名称
export function getApiName(data: { api_id: string }) {
  return request('/apiname/', {
    method: 'POST',
    body: data,
  });
}

// 提交创建任务
export function addTask(data: any) {
  return request('/taskadd/', {
    method: 'POST',
    body: data,
  });
}

// 获取任务列表
export function getTaskList(params?: {
  page?: number
  page_size?: number
  limit?: number
  offset?: number
  active_only?: boolean
  status?: number
}) {
  return request('/taskadd/', {
    method: 'GET',
    params,
  });
}

// 终止任务
export function stopTask(id: string | number) {
  return request(`/taskadd/${id}/`, {
    method: 'PATCH',
    body: { task_id: id, status: '2' },
  });
}

// 获取任务详情
export function getTaskDetail(id: string | number) {
  return request<any>(`/taskadd/${id}/`, {
    method: 'GET',
  });
}

// 获取交易员交易记录
export function getTraderDetail(id: string | number) {
  return request<any>(`/traderdetial/${id}/`, {
    method: 'GET',
  });
}

// 获取跟单猿跟单记录（仓位和历史）
export function getTradeOrder(id: string | number) {
  return request<any>(`/tradeorder/${id}/`, {
    method: 'GET',
  });
}

export type TaskPositionItem = {
  instId: string
  raw_symbol?: string
  mgnMode?: string
  posSide?: string
  side?: string
  leader_pos: string
  leader_pos_unit?: string
  follow_pos: string
  follow_pos_unit?: string
  leader_position?: Record<string, unknown>
  follow_position?: Record<string, unknown>
}

export type TaskPositionSummary = {
  positions: TaskPositionItem[]
  follow_only_positions: TaskPositionItem[]
  leader_snapshot_found?: boolean
  follow_ledger_found?: boolean
  leader_snapshot_saved_at_ms?: number | null
}

// 获取任务仓位对比（交易员快照 + 跟单持仓）
export function getTaskPositionSummary(taskId: string | number) {
  return request<TaskPositionSummary>(`/api/task_positions/${taskId}/summary/`, {
    method: 'GET',
    silent: true
  });
}

// 币coin API
export function getBicoinInfo() {
  return request('/bicoin/', {
    method: 'GET',
  });
}

export function updateBicoinInfo(data: any) {
  return request('/bicoin/', {
    method: 'PATCH',
    body: data,
  });
}

export function searchBicoinTrader(data: { search_name: string }) {
  return request('/bicoin/', {
    method: 'POST',
    body: data,
  });
}

// 删除 API
export function deleteApi(id: number | string) {
  return request(`/api/apiadd/${id}`, {
    method: 'DELETE'
  })
}

// 获取抢位任务列表
export function getGrabTaskList() {
  return request<any[]>('/api/grabtask/', {
    method: 'GET'
  })
}

// 停止抢位任务
export function stopGrabTask(id: number | string) {
  return request('/api/grabtask/', {
    method: 'PATCH',
    body: { id }
  })
}

export type LeaderInfoData = {
  detail: {
    nicknameTranslate?: string
    avatarUrl?: string
    descTranslate?: string
  }
  performance: {
    roi?: string | number
    pnl?: string | number
  }
  limit_info: {
    minCostPerOrderAmount?: string | number
    maxCostPerOrderAmount?: string | number
    fixAmtMinCopyAmount?: string | number
    fixAmtMaxCopyAmount?: string | number
    fixRatioMinCopyAmount?: string | number
    fixRatioMaxCopyAmount?: string | number
  }
}

// 获取抢位目标交易员详情与限额
export function getLeaderInfo(data: { uniqueName: string; exchange: number }) {
  const uniqueName = normalizeGrabLeaderId(data.uniqueName, data.exchange)

  if (!uniqueName) return Promise.reject(new Error('Invalid grab trader ID'))

  return request<LeaderInfoData>('/api/leader-info/', {
    method: 'POST',
    body: { ...data, uniqueName },
    silent: true
  })
}

// 创建抢位任务
export function createGrabTask(data: {
  uniqueName: string
  exchange: number
  nickname: string
  follow_type?: number
  investAmount: number
  costPerOrder: number
}) {
  const uniqueName = normalizeGrabLeaderId(data.uniqueName, data.exchange)

  if (!uniqueName) return Promise.reject(new Error('Invalid grab trader ID'))

  return request('/api/grabtask/', {
    method: 'POST',
    body: { ...data, uniqueName },
    silent: true
  })
}

export type EquityCalibrationPosition = {
  symbol: string
  margin_mode: 'cross' | 'isolated'
  position_side: 'long' | 'short'
  quantity: string
  revision: number
}

export type EquityCalibrationRequest = EquityCalibrationPosition & {
  request_id: string
  reason: 'manual_exchange_adjustment' | 'ledger_correction'
}

export function getEquityCalibrationPositions(taskId: string, signal?: AbortSignal) {
  return request<{ positions: EquityCalibrationPosition[] }>(`/api/task_positions/${taskId}/calibration/`, {
    method: 'GET', silent: true, signal
  })
}

export function calibrateEquityPosition(taskId: string, body: EquityCalibrationRequest) {
  return request<EquityCalibrationPosition>(`/api/task_positions/${taskId}/calibration/`, {
    method: 'POST', body, silent: true
  })
}
