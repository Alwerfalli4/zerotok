import { useState, useEffect } from 'react'
import { Plus, Trash2, Zap, Globe, CheckCircle, XCircle, HelpCircle, Loader2 } from 'lucide-react'
import { apiClient } from '../lib/api'
import { cn, timeAgo } from '../lib/utils'
import { toast } from 'sonner'

export function ProxyManager() {
  const [proxies, setProxies] = useState<any[]>([])
  const [stats, setStats] = useState({ total: 0, alive: 0, dead: 0, unknown: 0 })
  const [showAdd, setShowAdd] = useState(false)
  const [newProxy, setNewProxy] = useState('')
  const [batchText, setBatchText] = useState('')
  const [showBatch, setShowBatch] = useState(false)
  const [testing, setTesting] = useState<string | null>(null)
  const [testingAll, setTestingAll] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [proxRes, statsRes] = await Promise.all([
        apiClient.getProxies(),
        apiClient.getProxyStats(),
      ])
      setProxies(proxRes.data)
      setStats(statsRes.data)
    } catch {}
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newProxy.trim()) return
    try {
      await apiClient.addProxy(newProxy.trim())
      toast.success('تم إضافة البروكسي')
      setNewProxy('')
      setShowAdd(false)
      fetchData()
    } catch {
      toast.error('فشل إضافة البروكسي')
    }
  }

  const handleBatchAdd = async () => {
    const addresses = batchText.split('\n').map((l) => l.trim()).filter(Boolean)
    if (addresses.length === 0) return
    try {
      const res = await apiClient.addProxiesBatch(addresses)
      toast.success(`تم إضافة ${res.data.length} بروكسي`)
      setBatchText('')
      setShowBatch(false)
      fetchData()
    } catch {
      toast.error('فشل إضافة البروكسي')
    }
  }

  const handleRemove = async (id: string) => {
    try {
      await apiClient.removeProxy(id)
      toast.success('تم حذف البروكسي')
      fetchData()
    } catch {
      toast.error('فشل الحذف')
    }
  }

  const handleTest = async (id: string) => {
    setTesting(id)
    try {
      const res = await apiClient.testProxy(id)
      if (res.data.status === 'alive') {
        toast.success(`البروكسي يعمل — ${res.data.latency}ms`)
      } else {
        toast.error('البروكسي لا يعمل')
      }
      fetchData()
    } catch {
      toast.error('فشل اختبار البروكسي')
    } finally {
      setTesting(null)
    }
  }

  const handleTestAll = async () => {
    setTestingAll(true)
    try {
      await apiClient.testAllProxies()
      toast.success('تم اختبار جميع البروكسي')
      fetchData()
    } catch {
      toast.error('فشل اختبار البروكسي')
    } finally {
      setTestingAll(false)
    }
  }

  const statusIcons: Record<string, any> = {
    alive: CheckCircle,
    dead: XCircle,
    unknown: HelpCircle,
  }

  const statusColors: Record<string, string> = {
    alive: 'text-green-400',
    dead: 'text-red-400',
    unknown: 'text-muted-foreground',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">إدارة البروكسي</h2>
          <p className="text-sm text-muted-foreground mt-1">إدارة واختبار البروكسي</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleTestAll}
            disabled={testingAll || proxies.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-secondary/80 transition-colors disabled:opacity-50"
          >
            {testingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            <span>اختبار الكل</span>
          </button>
          <button
            onClick={() => setShowBatch(!showBatch)}
            className="px-4 py-2.5 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-secondary/80 transition-colors"
          >
            إضافة دفعة
          </button>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors glow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold">{stats.total}</div>
          <div className="text-xs text-muted-foreground mt-1">الإجمالي</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-green-400">{stats.alive}</div>
          <div className="text-xs text-muted-foreground mt-1">يعمل</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-red-400">{stats.dead}</div>
          <div className="text-xs text-muted-foreground mt-1">لا يعمل</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-muted-foreground">{stats.unknown}</div>
          <div className="text-xs text-muted-foreground mt-1">غير مختبر</div>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="glass rounded-xl p-4 flex gap-3 animate-slide-up">
          <input
            type="text"
            value={newProxy}
            onChange={(e) => setNewProxy(e.target.value)}
            placeholder="http://host:port أو user:pass@host:port"
            className="flex-1 px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
          />
          <button type="submit" className="px-6 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90">
            إضافة
          </button>
        </form>
      )}

      {showBatch && (
        <div className="glass rounded-xl p-4 space-y-3 animate-slide-up">
          <textarea
            value={batchText}
            onChange={(e) => setBatchText(e.target.value)}
            placeholder="بروكسي في كل سطر&#10;http://host:port&#10;user:pass@host:port"
            rows={6}
            className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary font-mono"
          />
          <button
            onClick={handleBatchAdd}
            className="px-6 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90"
          >
            إضافة الدفعة
          </button>
        </div>
      )}

      <div className="space-y-2">
        {proxies.length === 0 ? (
          <div className="glass rounded-xl p-12 text-center">
            <Globe className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">لا توجد بروكسي بعد</p>
          </div>
        ) : (
          proxies.map((proxy) => {
            const StatusIcon = statusIcons[proxy.status] || HelpCircle
            return (
              <div key={proxy.id} className="glass rounded-xl p-4 flex items-center justify-between hover:glow-sm transition-all">
                <div className="flex items-center gap-3">
                  <StatusIcon className={cn('w-5 h-5', statusColors[proxy.status])} />
                  <div>
                    <div className="text-sm font-medium font-mono">{proxy.address}</div>
                    <div className="text-xs text-muted-foreground">
                      {proxy.latency ? `${proxy.latency}ms` : '—'}
                      {proxy.lastTested && ` · ${timeAgo(proxy.lastTested)}`}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleTest(proxy.id)}
                    disabled={testing === proxy.id}
                    className="px-3 py-1.5 bg-secondary text-secondary-foreground rounded-lg text-xs font-medium hover:bg-secondary/80 transition-colors disabled:opacity-50"
                  >
                    {testing === proxy.id ? 'جاري...' : 'اختبار'}
                  </button>
                  <button
                    onClick={() => handleRemove(proxy.id)}
                    className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
