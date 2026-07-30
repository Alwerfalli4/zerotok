import { useState, useEffect } from 'react'
import { Play, Square, Plus, Eye, Heart, Share2, Star, Repeat2, MessageCircle, Radio, Loader2, Globe, Zap, Clock, Timer } from 'lucide-react'
import { apiClient, socket } from '../lib/api'
import { formatNumber, timeAgo, cn } from '../lib/utils'
import { toast } from 'sonner'

const TASK_ICONS: Record<string, any> = {
  'Up Views': Eye,
  'Up Hearts': Heart,
  'Up Shares': Share2,
  'Up Favorites': Star,
  'Up Comments Hearts': MessageCircle,
  'Up Live Views': Radio,
  'Up Reposts': Repeat2,
}

const TASK_LABELS: Record<string, string> = {
  'Up Views': 'زيادة المشاهدات',
  'Up Hearts': 'زيادة الإعجابات',
  'Up Shares': 'زيادة المشاركات',
  'Up Favorites': 'زيادة المفضلة',
  'Up Comments Hearts': 'إعجابات التعليقات',
  'Up Live Views': 'مشاهدات البث المباشر',
  'Up Reposts': 'إعادة النشر',
}

export function TaskManager() {
  const [tasks, setTasks] = useState<any[]>([])
  const [providers, setProviders] = useState<Record<string, any>>({})
  const [availableTasks, setAvailableTasks] = useState<string[]>([])
  const [proxies, setProxies] = useState<any[]>([])
  const [sessions, setSessions] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [cooldown, setCooldown] = useState({ inCooldown: false, remaining: 0, cooldownMinutes: 5, totalBoosts: 0 })

  const [form, setForm] = useState({
    videoUrl: '',
    taskType: 'Up Views',
    provider: 'zefoy',
    proxyId: '',
    sessionId: '',
    limit: 0,
    minLimit: 0,
    maxTimeHours: 0,
    headless: true,
    autoCaptcha: true,
    retryTimeout: 1,
  })

  useEffect(() => {
    fetchData()
    fetchCooldown()
    if (socket) {
      socket.on('task:progress', () => fetchData())
      socket.on('task:finished', () => { fetchData(); fetchCooldown() })
      socket.on('task:created', () => fetchData())
      socket.on('task:started', () => fetchData())
    }
    const timer = setInterval(() => {
      setCooldown((prev) => {
        if (prev.inCooldown && prev.remaining > 0) {
          const next = prev.remaining - 1
          if (next <= 0) return { ...prev, inCooldown: false, remaining: 0 }
          return { ...prev, remaining: next }
        }
        return prev
      })
    }, 1000)
    return () => {
      if (socket) {
        socket.off('task:progress'); socket.off('task:finished'); socket.off('task:created'); socket.off('task:started')
      }
      clearInterval(timer)
    }
  }, [])

  const fetchCooldown = async () => {
    try {
      const res = await apiClient.getCooldownStatus()
      setCooldown(res.data)
    } catch {}
  }

  const fetchData = async () => {
    try {
      const [tasksRes, provRes, proxRes, sessRes] = await Promise.all([
        apiClient.getTasks(),
        apiClient.getProviders(),
        apiClient.getProxies(),
        apiClient.getSessions(),
      ])
      setTasks(tasksRes.data)
      setProviders(provRes.data)
      setAvailableTasks(provRes.data?.zefoy?.tasks || [])
      setProxies(proxRes.data)
      setSessions(sessRes.data)
    } catch {}
  }

  const onProviderChange = (provider: string) => {
    setForm({ ...form, provider })
    const tasks = providers[provider]?.tasks || []
    setAvailableTasks(tasks)
    if (tasks.length > 0 && !tasks.includes(form.taskType)) {
      setForm((f) => ({ ...f, taskType: tasks[0] }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.videoUrl.trim()) {
      toast.error('يرجى إدخال رابط الفيديو')
      return
    }
    setSubmitting(true)
    try {
      await apiClient.createTask({
        ...form,
        proxyId: form.proxyId || null,
        sessionId: form.sessionId || null,
      })
      toast.success('تم إنشاء المهمة بنجاح')
      setShowForm(false)
      setForm({ ...form, videoUrl: '' })
      fetchData()
      fetchCooldown()
    } catch (err: any) {
      if (err.response?.status === 429) {
        const remaining = err.response?.data?.cooldownRemaining || 0
        setCooldown({ ...cooldown, inCooldown: true, remaining })
        toast.error(err.response?.data?.error || 'يجب الانتظار قبل بدء عملية جديدة')
      } else {
        toast.error(err.response?.data?.error || 'فشل إنشاء المهمة')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleStop = async (id: string) => {
    try {
      await apiClient.stopTask(id)
      toast.success('تم إيقاف المهمة')
      fetchData()
    } catch {
      toast.error('فشل إيقاف المهمة')
    }
  }

  const statusColors: Record<string, string> = {
    running: 'bg-green-500/10 text-green-400 border-green-500/20',
    pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    completed: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    error: 'bg-red-500/10 text-red-400 border-red-500/20',
    stopped: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
  }

  const statusLabels: Record<string, string> = {
    running: 'قيد التشغيل',
    pending: 'في الانتظار',
    completed: 'مكتملة',
    error: 'خطأ',
    stopped: 'متوقفة',
  }

  return (
    <div className="space-y-6">
      {cooldown.inCooldown && (
        <div className="glass rounded-xl p-4 flex items-center gap-3 border border-primary/30">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Timer className="w-5 h-5 text-primary animate-pulse" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium">يجب الانتظار قبل بدء عملية جديدة</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              الوقت المتبقي: <span className="text-primary font-bold">{Math.floor(cooldown.remaining / 60)}:{String(cooldown.remaining % 60).padStart(2, '0')}</span>
            </div>
          </div>
          <div className="h-2 w-32 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-1000"
              style={{ width: `${Math.min((cooldown.remaining / (cooldown.cooldownMinutes * 60)) * 100, 100)}%` }}
            />
          </div>
        </div>
      )}

      {!cooldown.inCooldown && cooldown.totalBoosts > 0 && (
        <div className="glass rounded-xl p-3 flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="w-4 h-4 text-primary" />
          <span>إجمالي عملياتك: <span className="text-primary font-bold">{cooldown.totalBoosts}</span></span>
          <span className="mr-2">·</span>
          <span>مؤقت الانتظار: <span className="text-primary font-bold">{cooldown.cooldownMinutes} دقيقة</span></span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">إدارة المهام</h2>
          <p className="text-sm text-muted-foreground mt-1">إنشاء وإدارة مهام زيادة التفاعل</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors glow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>مهمة جديدة</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass rounded-xl p-6 space-y-4 animate-slide-up">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">رابط فيديو TikTok</label>
              <input
                type="url"
                value={form.videoUrl}
                onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                placeholder="https://www.tiktok.com/@user/video/123456"
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">المزود</label>
              <select
                value={form.provider}
                onChange={(e) => onProviderChange(e.target.value)}
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              >
                {Object.entries(providers).map(([key, val]: [string, any]) => (
                  <option key={key} value={key}>{val.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">نوع المهمة</label>
              <select
                value={form.taskType}
                onChange={(e) => setForm({ ...form, taskType: e.target.value })}
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              >
                {availableTasks.map((task) => (
                  <option key={task} value={task}>{TASK_LABELS[task] || task}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">البروكسي (اختياري)</label>
              <select
                value={form.proxyId}
                onChange={(e) => setForm({ ...form, proxyId: e.target.value })}
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              >
                <option value="">عشوائي / بدون</option>
                {proxies.map((p) => (
                  <option key={p.id} value={p.id}>{p.address}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">الجلسة (اختياري)</label>
              <select
                value={form.sessionId}
                onChange={(e) => setForm({ ...form, sessionId: e.target.value })}
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              >
                <option value="">بدون جلسة</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">حد التراكم (0 = غير محدود)</label>
              <input
                type="number"
                value={form.limit}
                onChange={(e) => setForm({ ...form, limit: parseInt(e.target.value) || 0 })}
                min={0}
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">الحد الأدنى في 60 دقيقة</label>
              <input
                type="number"
                value={form.minLimit}
                onChange={(e) => setForm({ ...form, minLimit: parseInt(e.target.value) || 0 })}
                min={0}
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">أقصى مدة (ساعات)</label>
              <input
                type="number"
                value={form.maxTimeHours}
                onChange={(e) => setForm({ ...form, maxTimeHours: parseInt(e.target.value) || 0 })}
                min={0}
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">مهلة إعادة المحاولة (دقائق)</label>
              <input
                type="number"
                value={form.retryTimeout}
                onChange={(e) => setForm({ ...form, retryTimeout: parseInt(e.target.value) || 1 })}
                min={1}
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoCaptcha}
                onChange={(e) => setForm({ ...form, autoCaptcha: e.target.checked })}
                className="w-4 h-4 rounded accent-primary"
              />
              <span className="text-sm">حل الكابتشا تلقائيًا</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.headless}
                onChange={(e) => setForm({ ...form, headless: e.target.checked })}
                className="w-4 h-4 rounded accent-primary"
              />
              <span className="text-sm">وضع خفي (Headless)</span>
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>بدء المهمة</span>
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-6 py-2.5 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-secondary/80 transition-colors"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {tasks.length === 0 ? (
          <div className="glass rounded-xl p-12 text-center">
            <Zap className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">لا توجد مهام بعد. ابدأ بإنشاء مهمة جديدة!</p>
          </div>
        ) : (
          tasks.map((task) => {
            const Icon = TASK_ICONS[task.taskType] || Eye
            return (
              <div key={task.id} className="glass rounded-xl p-4 hover:glow-sm transition-all duration-300">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{TASK_LABELS[task.taskType] || task.taskType}</span>
                        <span className={cn(
                          'text-xs px-2 py-0.5 rounded-full border',
                          statusColors[task.status] || statusColors.pending
                        )}>
                          {statusLabels[task.status] || task.status}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate mt-0.5">{task.videoUrl}</div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Globe className="w-3 h-3" /> {task.provider}</span>
                        <span>{timeAgo(task.startedAt)}</span>
                        {task.error && <span className="text-red-400">خطأ: {task.error}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-left">
                      <div className="text-lg font-bold text-primary">{formatNumber(task.accumulated)}</div>
                      {task.limit > 0 && (
                        <div className="text-xs text-muted-foreground">/ {formatNumber(task.limit)}</div>
                      )}
                    </div>
                    {task.status === 'running' && (
                      <button
                        onClick={() => handleStop(task.id)}
                        className="w-9 h-9 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 flex items-center justify-center transition-colors"
                      >
                        <Square className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {task.limit > 0 && (
                  <div className="mt-3 h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${Math.min((task.accumulated / task.limit) * 100, 100)}%` }}
                    />
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
