import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Mail, Lock, User, Loader2, Zap, Check } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { toast } from 'sonner'

export function Register() {
  const { register, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const passwordsMatch = password === confirmPassword
  const passwordLongEnough = password.length >= 6
  const canSubmit = name && email && passwordLongEnough && passwordsMatch

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) {
      if (!passwordLongEnough) toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل')
      else if (!passwordsMatch) toast.error('كلمتا المرور غير متطابقتين')
      return
    }
    setLoading(true)
    try {
      await register(name, email, password, confirmPassword)
      toast.success('تم إنشاء الحساب بنجاح')
      navigate('/')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'فشل إنشاء الحساب')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <Zap className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold gradient-text">ZeroTok</h1>
          <p className="text-sm text-muted-foreground mt-2">أنشئ حسابك وابدأ زيادة التفاعل</p>
        </div>

        <form onSubmit={handleSubmit} className="glass rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">الاسم</label>
            <div className="relative">
              <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسمك"
                className="w-full pr-10 pl-4 py-3 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary transition-colors"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">البريد الإلكتروني</label>
            <div className="relative">
              <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pr-10 pl-4 py-3 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary transition-colors"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">كلمة المرور</label>
            <div className="relative">
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 أحرف على الأقل"
                className="w-full pr-10 pl-4 py-3 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary transition-colors"
                required
              />
            </div>
            {password && (
              <div className="flex items-center gap-1 mt-1.5 text-xs">
                <Check className={`w-3 h-3 ${passwordLongEnough ? 'text-green-400' : 'text-muted-foreground'}`} />
                <span className={passwordLongEnough ? 'text-green-400' : 'text-muted-foreground'}>6 أحرف على الأقل</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">تأكيد كلمة المرور</label>
            <div className="relative">
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pr-10 pl-4 py-3 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary transition-colors"
                required
              />
            </div>
            {confirmPassword && (
              <div className="flex items-center gap-1 mt-1.5 text-xs">
                <Check className={`w-3 h-3 ${passwordsMatch ? 'text-green-400' : 'text-red-400'}`} />
                <span className={passwordsMatch ? 'text-green-400' : 'text-red-400'}>
                  {passwordsMatch ? 'متطابقة' : 'غير متطابقة'}
                </span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !canSubmit}
            className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 glow-sm"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>إنشاء الحساب</span>
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-card px-2 text-muted-foreground">أو</span>
            </div>
          </div>

          <button
            type="button"
            onClick={loginWithGoogle}
            className="w-full py-3 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-secondary/80 transition-colors flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span>التسجيل بـ Google</span>
          </button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          لديك حساب بالفعل؟{' '}
          <Link to="/login" className="text-primary hover:underline font-medium">
            تسجيل الدخول
          </Link>
        </p>
      </div>
    </div>
  )
}
