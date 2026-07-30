import { useState, useEffect } from 'react'
import { Eye, Heart, Share2, Star, Repeat2, MessageCircle, Radio, Activity, Zap, TrendingUp, Clock } from 'lucide-react'
import { apiClient } from '../lib/api'
import { formatNumber, timeAgo } from '../lib/utils'
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, BarChart, Bar } from 'recharts'

interface Stats {
  tasks: {
    totalTasks: number
    totalViews: number
    totalHearts: number
    totalShares: number
    totalFavorites: number
    totalReposts: number
    totalCommentsHearts: number
    totalLiveViews: number
    totalAccumulated: number
    activeTasks: number
  }
  proxies: { total: number; alive: number; dead: number; unknown: number }
  sessions: { total: number; active: number; idle: number }
  uptime: number
}

const chartData = Array.from({ length: 20 }, (_, i) => ({
  time: `${i}m`,
  views: Math.floor(Math.random() * 500) + 100,
  hearts: Math.floor(Math.random() * 200) + 50,
}))

export function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [recentTasks, setRecentTasks] = useState<any[]>([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, tasksRes] = await Promise.all([
          apiClient.getStats(),
          apiClient.getTasks(),
        ])
        setStats(statsRes.data)
        setRecentTasks(tasksRes.data.slice(0, 5))
      } catch {}
    }
    fetchData()
    const interval = setInterval(fetchData, 5000)
    return () => clearInterval(interval)
  }, [])

  const cards = [
    { label: 'المشاهدات', value: stats?.tasks.totalViews || 0, icon: Eye, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'الإعجابات', value: stats?.tasks.totalHearts || 0, icon: Heart, color: 'text-red-400', bg: 'bg-red-500/10' },
    { label: 'المشاركات', value: stats?.tasks.totalShares || 0, icon: Share2, color: 'text-green-400', bg: 'bg-green-500/10' },
    { label: 'المفضلة', value: stats?.tasks.totalFavorites || 0, icon: Star, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
    { label: 'إعادة النشر', value: stats?.tasks.totalReposts || 0, icon: Repeat2, color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { label: 'إعجابات التعليقات', value: stats?.tasks.totalCommentsHearts || 0, icon: MessageCircle, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { label: 'مشاهدات البث', value: stats?.tasks.totalLiveViews || 0, icon: Radio, color: 'text-orange-400', bg: 'bg-orange-500/10' },
    { label: 'المجموع الكلي', value: stats?.tasks.totalAccumulated || 0, icon: Zap, color: 'text-primary', bg: 'bg-primary/10' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">لوحة التحكم</h2>
          <p className="text-sm text-muted-foreground mt-1">نظرة عامة على أداء المنصة</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="w-4 h-4" />
          <span>وقت التشغيل: {Math.floor((stats?.uptime || 0) / 60)}د</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="glass rounded-xl p-4 hover:glow-sm transition-all duration-300">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${card.color}`} />
                </div>
                <TrendingUp className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="text-2xl font-bold">{formatNumber(card.value)}</div>
              <div className="text-xs text-muted-foreground mt-1">{card.label}</div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">نشاط المشاهدات والإعجابات</h3>
            <Activity className="w-5 h-5 text-primary" />
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(322 81% 56%)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="hsl(322 81% 56%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="heartsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(0 84% 60%)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="hsl(0 84% 60%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="time" stroke="hsl(240 5% 64.9%)" fontSize={11} />
              <YAxis stroke="hsl(240 5% 64.9%)" fontSize={11} />
              <Tooltip
                contentStyle={{
                  background: 'hsl(240 10% 8%)',
                  border: '1px solid hsl(240 4% 16%)',
                  borderRadius: '8px',
                }}
              />
              <Area type="monotone" dataKey="views" stroke="hsl(322 81% 56%)" fill="url(#viewsGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="hearts" stroke="hsl(0 84% 60%)" fill="url(#heartsGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass rounded-xl p-5">
          <h3 className="font-semibold mb-4">إحصائيات سريعة</h3>
          <div className="space-y-3">
            <StatRow label="المهام النشطة" value={stats?.tasks.activeTasks || 0} color="text-primary" />
            <StatRow label="إجمالي المهام" value={stats?.tasks.totalTasks || 0} color="text-blue-400" />
            <StatRow label="بروكسي نشط" value={`${stats?.proxies.alive || 0}/${stats?.proxies.total || 0}`} color="text-green-400" />
            <StatRow label="جلسات محفوظة" value={stats?.sessions.total || 0} color="text-yellow-400" />
          </div>

          <div className="mt-6">
            <h4 className="text-sm font-medium text-muted-foreground mb-3">توزيع المهام</h4>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={[
                { name: 'مشاهدات', value: stats?.tasks.totalViews || 0 },
                { name: 'إعجابات', value: stats?.tasks.totalHearts || 0 },
                { name: 'مشاركات', value: stats?.tasks.totalShares || 0 },
                { name: 'مفضلة', value: stats?.tasks.totalFavorites || 0 },
              ]}>
                <XAxis dataKey="name" stroke="hsl(240 5% 64.9%)" fontSize={10} />
                <Tooltip
                  contentStyle={{
                    background: 'hsl(240 10% 8%)',
                    border: '1px solid hsl(240 4% 16%)',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="value" fill="hsl(322 81% 56%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="glass rounded-xl p-5">
        <h3 className="font-semibold mb-4">آخر المهام</h3>
        {recentTasks.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">لا توجد مهام بعد</p>
        ) : (
          <div className="space-y-2">
            {recentTasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${
                    task.status === 'running' ? 'bg-green-400 animate-pulse' :
                    task.status === 'completed' ? 'bg-blue-400' :
                    task.status === 'error' ? 'bg-red-400' : 'bg-yellow-400'
                  }`} />
                  <div>
                    <div className="text-sm font-medium">{task.taskType}</div>
                    <div className="text-xs text-muted-foreground truncate max-w-xs">{task.videoUrl}</div>
                  </div>
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-primary">{formatNumber(task.accumulated)}</div>
                  <div className="text-xs text-muted-foreground">{timeAgo(task.startedAt)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function StatRow({ label, value, color }: { label: string; value: any; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`text-sm font-bold ${color}`}>{value}</span>
    </div>
  )
}
