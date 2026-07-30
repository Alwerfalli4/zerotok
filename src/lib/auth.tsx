import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { apiClient } from './api'

interface User {
  _id: string
  name: string
  email: string
  avatar?: string | null
  role: string
  totalBoosts?: number
  cooldownMinutes?: number
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string, confirmPassword: string) => Promise<void>
  loginWithGoogle: () => void
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    const token = localStorage.getItem('zerotok_token')
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const res = await apiClient.getMe()
      setUser(res.data.user)
    } catch {
      localStorage.removeItem('zerotok_token')
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    const res = await apiClient.login(email, password)
    localStorage.setItem('zerotok_token', res.data.token)
    setUser(res.data.user)
  }

  const register = async (name: string, email: string, password: string, confirmPassword: string) => {
    const res = await apiClient.register(name, email, password, confirmPassword)
    localStorage.setItem('zerotok_token', res.data.token)
    setUser(res.data.user)
  }

  const loginWithGoogle = () => {
    window.location.href = `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/auth/google`
  }

  const logout = async () => {
    try {
      await apiClient.logout()
    } catch {}
    localStorage.removeItem('zerotok_token')
    setUser(null)
  }

  const refreshUser = async () => {
    try {
      const res = await apiClient.getMe()
      setUser(res.data.user)
    } catch {}
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
