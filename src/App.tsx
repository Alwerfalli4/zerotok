import { useState, useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { AuthSuccess } from './pages/AuthSuccess'
import { ServiceSelect } from './pages/ServiceSelect'
import { ServicePage } from './pages/ServicePage'
import { AuthProvider, useAuth } from './lib/auth'
import { socket } from './lib/api'
import { toast } from 'sonner'
import { Loader2, Zap } from 'lucide-react'

function ProtectedApp() {
  const { user, loading } = useAuth()

  useEffect(() => {
    if (!user || !socket) return
    socket.on('connect', () => {})
    socket.on('disconnect', () => {})
    socket.on('captcha:required', () => {
      toast.warning('مطلوب حل الكابتشا!')
    })
    socket.on('task:progress', (data: any) => {
      toast.success(`+${data.increment} | المجموع: ${data.accumulated}`, { duration: 2000 })
    })
    socket.on('task:error', (data: any) => {
      toast.error(`خطأ في المهمة: ${data.error}`)
    })
    return () => { socket?.off() }
  }, [user])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10">
            <Zap className="w-8 h-8 text-primary" />
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>جاري التحميل...</span>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/auth/success" element={<AuthSuccess />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/register" element={<Navigate to="/" replace />} />
      <Route path="/auth/success" element={<AuthSuccess />} />
      <Route path="/" element={<ServiceSelect />} />
      <Route path="/service/:serviceId" element={<ServicePage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <ProtectedApp />
      </HashRouter>
    </AuthProvider>
  )
}
