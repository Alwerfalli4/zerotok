import { LayoutDashboard, ListTodo, Globe, KeyRound, ScrollText, Settings as SettingsIcon, Zap, Wifi, WifiOff, LogOut, User as UserIcon } from 'lucide-react'
import { cn } from '../lib/utils'

type Page = 'dashboard' | 'tasks' | 'proxies' | 'sessions' | 'logs' | 'settings'

interface SidebarProps {
  currentPage: Page
  onNavigate: (page: Page) => void
  connected: boolean
  user?: { name: string; email: string; avatar?: string | null; totalBoosts?: number } | null
  onLogout?: () => void
}

const navItems: { id: Page; label: string; icon: any }[] = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
  { id: 'tasks', label: 'المهام', icon: ListTodo },
  { id: 'proxies', label: 'البروكسي', icon: Globe },
  { id: 'sessions', label: 'الجلسات', icon: KeyRound },
  { id: 'logs', label: 'سجل النشاط', icon: ScrollText },
  { id: 'settings', label: 'الإعدادات', icon: SettingsIcon },
]

export function Sidebar({ currentPage, onNavigate, connected, user, onLogout }: SidebarProps) {
  return (
    <aside className="w-64 bg-card border-l border-border flex flex-col shrink-0">
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center glow-sm">
            <Zap className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold gradient-text">ZeroTok</h1>
            <p className="text-xs text-muted-foreground">لوحة التحكم</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentPage === item.id
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-primary/15 text-primary glow-sm'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              )}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span>{item.label}</span>
              {isActive && <div className="w-1.5 h-1.5 rounded-full bg-primary mr-auto" />}
            </button>
          )
        })}
      </nav>

      <div className="p-4 border-t border-border space-y-3">
        {user && (
          <div className="flex items-center gap-3 px-3 py-2.5 bg-secondary/50 rounded-lg">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <UserIcon className="w-4 h-4 text-primary" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{user.name}</div>
              <div className="text-xs text-muted-foreground truncate">{user.email}</div>
            </div>
          </div>
        )}

        <div className={cn(
          'flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium',
          connected ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
        )}>
          {connected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          <span>{connected ? 'متصل بالخادم' : 'غير متصل'}</span>
          <div className={cn(
            'w-2 h-2 rounded-full mr-auto',
            connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'
          )} />
        </div>

        {onLogout && (
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        )}
      </div>
    </aside>
  )
}
