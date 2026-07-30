import axios from 'axios'
import { io as initIo, type Socket } from 'socket.io-client'

const API_BASE = '/api'

const api = axios.create({ baseURL: API_BASE })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('zerotok_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

const socket: Socket | null = initIo({ transports: ['websocket', 'polling'], reconnection: true, reconnectionAttempts: 2 })
socket.on('connect_error', () => {})

export { socket }

export const apiClient = {
  // Auth
  register: (name: string, email: string, password: string, confirmPassword: string) =>
    api.post('/auth/register', { name, email, password, confirmPassword }),
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  updateAuthSettings: (data: any) => api.put('/auth/settings', data),

  // Tasks
  getTasks: () => api.get('/tasks'),
  getActiveTasks: () => api.get('/tasks/active'),
  getTaskStats: () => api.get('/tasks/stats'),
  getProviders: () => api.get('/tasks/providers'),
  getAvailableTasks: (provider: string) => api.get(`/tasks/available-tasks?provider=${provider}`),
  createTask: (data: any) => api.post('/tasks', data),
  stopTask: (id: string) => api.post(`/tasks/${id}/stop`),
  resolveCaptcha: (result: boolean) => api.post('/tasks/captcha/resolve', { result }),
  getCooldownStatus: () => api.get('/tasks/cooldown/status'),

  // Proxies
  getProxies: () => api.get('/proxies'),
  getProxyStats: () => api.get('/proxies/stats'),
  addProxy: (address: string) => api.post('/proxies', { address }),
  addProxiesBatch: (addresses: string[]) => api.post('/proxies/batch', { addresses }),
  removeProxy: (id: string) => api.delete(`/proxies/${id}`),
  testProxy: (id: string) => api.post(`/proxies/${id}/test`),
  testAllProxies: () => api.post('/proxies/test-all'),

  // Sessions
  getSessions: () => api.get('/sessions'),
  createSession: (data: any) => api.post('/sessions', data),
  deleteSession: (id: string) => api.delete(`/sessions/${id}`),
  updateSession: (id: string, data: any) => api.patch(`/sessions/${id}`, data),

  // Stats
  getStats: () => api.get('/stats'),

  // Settings
  getSettings: () => api.get('/settings'),
  updateSettings: (data: any) => api.put('/settings', data),

  // Logs
  getLogs: (params?: any) => api.get('/logs', { params }),
  clearLogs: () => api.delete('/logs'),

  // Health
  getHealth: () => api.get('/health'),

  // TikTok
  getVideoInfo: (url: string) => api.post('/tiktok/video-info', { url }),
  getVideoStats: (url: string) => api.post('/tiktok/video-stats', { url }),
  getComments: (url: string, search?: string, limit?: number) =>
    api.post('/tiktok/comments', { url, search, limit }),
}
