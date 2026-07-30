import { useState, useEffect } from 'react'
import { ScrollText, Trash2, Search, Info, CheckCircle, AlertTriangle, XCircle, Zap } from 'lucide-react'
import { apiClient } from '../lib/api'
import { cn, formatTime } from '../lib/utils'
import { toast } from 'sonner'

const levelConfig: Record<string, { icon: any; color: string; bg: string }> = {
  info: { icon: Info, color: 'text-blue-400', bg: 'bg-blue-500/10' },
  success: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/10' },
  warn: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
  error: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10' },
}

export function ActivityLog() {
  const [logs, setLogs] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')

  useEffect(() => {
    fetchLogs()
    const interval = setInterval(fetchLogs, 3000)
    return () => clearInterval(interval)
  }, [search, filter])

  const fetchLogs = async () => {
    try {
      const params: any = { limit: 200 }
      if (filter) params.level = filter
      if (search) params.search = search
      const res = await apiClient.getLogs(params)
      setLogs(res.data)
    } catch {}
  }

  const handleClear = async () => {
    try {
      await apiClient.clearLogs()
      toast.success('تم مسح السجل')
      fetchLogs()
    } catch {
      toast.error('فشل مسح السجل')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">سجل النشاط</h2>
          <p className="text-sm text-muted-foreground mt-1">سجل عمليات البوت في الوقت الفعلي</p>
        </div>
        <button
          onClick={handleClear}
          className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 text-red-400 rounded-lg font-medium hover:bg-red-500/20 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          <span>مسح السجل</span>
        </button>
      </div>

      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث في السجل..."
            className="w-full pr-10 pl-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
        >
          <option value="">الكل</option>
          <option value="info">معلومات</option>
          <option value="success">نجاح</option>
          <option value="warn">تحذير</option>
          <option value="error">خطأ</option>
        </select>
      </div>

      <div className="glass rounded-xl p-4 max-h-[600px] overflow-y-auto scrollbar-thin">
        {logs.length === 0 ? (
          <div className="text-center py-12">
            <ScrollText className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">لا توجد سجلات بعد</p>
          </div>
        ) : (
          <div className="space-y-1">
            {logs.map((log) => {
              const config = levelConfig[log.level] || levelConfig.info
              const Icon = config.icon
              return (
                <div
                  key={log.id}
                  className={cn(
                    'flex items-start gap-3 p-3 rounded-lg hover:bg-secondary/50 transition-colors animate-fade-in'
                  )}
                >
                  <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', config.bg)}>
                    <Icon className={cn('w-4 h-4', config.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm">{log.message}</div>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                      <span>{formatTime(log.timestamp)}</span>
                      {log.taskId && <span>· {log.taskId.slice(0, 8)}</span>}
                      {log.accumulated && (
                        <span className="flex items-center gap-0.5 text-primary">
                          <Zap className="w-3 h-3" /> +{log.accumulated}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
