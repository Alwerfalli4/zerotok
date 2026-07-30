import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Users, Heart, MessageCircle, Eye, Share2, Zap, LogOut, Clock, TrendingUp } from 'lucide-react'
import { useState, useEffect } from 'react'
import { apiClient } from '../lib/api'

const SERVICES = [
  { id: 'followers', label: 'متابعين', desc: 'زيادة عدد المتابعين', icon: Users, color: 'from-cyan-500 to-blue-500' },
  { id: 'hearts', label: 'إعجابات', desc: 'زيادة الإعجابات على الفيديو', icon: Heart, color: 'from-pink-500 to-rose-500' },
  { id: 'comments-hearts', label: 'إعجابات التعليقات', desc: 'زيادة الإعجابات على تعليق محدد', icon: MessageCircle, color: 'from-amber-500 to-orange-500' },
  { id: 'views', label: 'مشاهدات', desc: 'زيادة عدد المشاهدات', icon: Eye, color: 'from-green-500 to-emerald-500' },
  { id: 'shares', label: 'مشاركات', desc: 'زيادة عدد المشاركات', icon: Share2, color: 'from-violet-500 to-purple-500' },
]

export function ServiceSelect() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [cooldown, setCooldown] = useState({ inCooldown: false, remaining: 0, cooldownMinutes: 5, totalBoosts: 0 })

  useEffect(() => {
    apiClient.getCooldownStatus().then((res) => setCooldown(res.data)).catch(() => {})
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
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center glow-sm">
              <Zap className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold gradient-text">ZeroTok</h1>
              <p className="text-xs text-muted-foreground">اختر الخدمة التي تريدها</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden md:flex items-center gap-2 text-sm">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-primary font-bold text-xs">{user.name?.charAt(0)?.toUpperCase()}</span>
                </div>
                <span className="text-muted-foreground">{user.name}</span>
              </div>
            )}
            <button
              onClick={() => { logout(); navigate('/login') }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">خروج</span>
            </button>
          </div>
        </div>

        {/* Cooldown banner */}
        {cooldown.inCooldown && (
          <div className="glass rounded-xl p-4 mb-6 flex items-center gap-3 border border-primary/30">
            <Clock className="w-5 h-5 text-primary animate-pulse" />
            <div className="flex-1">
              <span className="text-sm">يجب الانتظار قبل بدء عملية جديدة — </span>
              <span className="text-primary font-bold">
                {Math.floor(cooldown.remaining / 60)}:{String(cooldown.remaining % 60).padStart(2, '0')}
              </span>
            </div>
            <div className="h-2 w-32 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-1000"
                style={{ width: `${Math.min((cooldown.remaining / (cooldown.cooldownMinutes * 60)) * 100, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Stats */}
        {cooldown.totalBoosts > 0 && (
          <div className="flex items-center gap-2 mb-6 text-sm text-muted-foreground">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span>إجمالي عملياتك: <span className="text-primary font-bold">{cooldown.totalBoosts}</span></span>
          </div>
        )}

        {/* Service cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICES.map((service) => {
            const Icon = service.icon
            return (
              <button
                key={service.id}
                onClick={() => navigate(`/service/${service.id}`)}
                className="glass rounded-2xl p-6 text-right hover:glow transition-all duration-300 hover:border-primary/30 group"
              >
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${service.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-lg font-bold mb-1">{service.label}</h3>
                <p className="text-sm text-muted-foreground">{service.desc}</p>
              </button>
            )
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-8">
          ZeroTok © 2024 — جميع الحقوق محفوظة
        </p>
      </div>
    </div>
  )
}
