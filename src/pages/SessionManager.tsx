import { useState, useEffect } from 'react'
import { Plus, Trash2, KeyRound, Globe, ShieldCheck, ShieldX, Clock } from 'lucide-react'
import { apiClient } from '../lib/api'
import { cn, timeAgo } from '../lib/utils'
import { toast } from 'sonner'

export function SessionManager() {
  const [sessions, setSessions] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', provider: 'zefoy', proxy: '', userAgent: '' })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const res = await apiClient.getSessions()
      setSessions(res.data)
    } catch {}
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiClient.createSession({
        name: form.name || `Session-${Date.now()}`,
        provider: form.provider,
        proxy: form.proxy || null,
        userAgent: form.userAgent || null,
      })
      toast.success('تم إنشاء الجلسة')
      setShowForm(false)
      setForm({ name: '', provider: 'zefoy', proxy: '', userAgent: '' })
      fetchData()
    } catch {
      toast.error('فشل إنشاء الجلسة')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await apiClient.deleteSession(id)
      toast.success('تم حذف الجلسة')
      fetchData()
    } catch {
      toast.error('فشل الحذف')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">إدارة الجلسات</h2>
          <p className="text-sm text-muted-foreground mt-1">إدارة جلسات الكوكيز والمتصفح</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors glow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>جلسة جديدة</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="glass rounded-xl p-6 space-y-4 animate-slide-up">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">اسم الجلسة</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="My Session"
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">المزود</label>
              <select
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              >
                <option value="zefoy">Zefoy</option>
                <option value="freer">Freer</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">البروكسي (اختياري)</label>
              <input
                type="text"
                value={form.proxy}
                onChange={(e) => setForm({ ...form, proxy: e.target.value })}
                placeholder="http://host:port"
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">User-Agent (اختياري)</label>
              <input
                type="text"
                value={form.userAgent}
                onChange={(e) => setForm({ ...form, userAgent: e.target.value })}
                placeholder="عشوائي تلقائيًا"
                className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
              />
            </div>
          </div>
          <button type="submit" className="px-6 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90">
            إنشاء
          </button>
        </form>
      )}

      <div className="space-y-2">
        {sessions.length === 0 ? (
          <div className="glass rounded-xl p-12 text-center">
            <KeyRound className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">لا توجد جلسات بعد</p>
          </div>
        ) : (
          sessions.map((session) => (
            <div key={session.id} className="glass rounded-xl p-4 flex items-center justify-between hover:glow-sm transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <KeyRound className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <div className="text-sm font-medium">{session.name}</div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Globe className="w-3 h-3" /> {session.provider}</span>
                    {session.cloudflareValid !== null && (
                      <span className={cn('flex items-center gap-1', session.cloudflareValid ? 'text-green-400' : 'text-red-400')}>
                        {session.cloudflareValid ? <ShieldCheck className="w-3 h-3" /> : <ShieldX className="w-3 h-3" />}
                        Cloudflare
                      </span>
                    )}
                    {session.providerValid !== null && (
                      <span className={cn('flex items-center gap-1', session.providerValid ? 'text-green-400' : 'text-red-400')}>
                        {session.providerValid ? <ShieldCheck className="w-3 h-3" /> : <ShieldX className="w-3 h-3" />}
                        Provider
                      </span>
                    )}
                    {session.lastUsed && (
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {timeAgo(session.lastUsed)}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={cn(
                  'text-xs px-2 py-0.5 rounded-full',
                  session.status === 'active' ? 'bg-green-500/10 text-green-400' : 'bg-secondary text-muted-foreground'
                )}>
                  {session.status === 'active' ? 'نشط' : 'خامل'}
                </span>
                <button
                  onClick={() => handleDelete(session.id)}
                  className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 flex items-center justify-center transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
