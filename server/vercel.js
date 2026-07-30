import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import session from 'express-session'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { authRouter } from './routes/auth.js'
import { tiktokRouter } from './routes/tiktok.js'
import { authMiddleware } from './middleware/auth.js'
import { sendBoost } from './services/boostService.js'
import { connectDB } from './db.js'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()

app.use(cors({ origin: true, credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use(cookieParser())
app.use(session({
  secret: process.env.SESSION_SECRET || 'zerotok_session_secret',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: process.env.NODE_ENV === 'production', maxAge: 24 * 60 * 60 * 1000 },
}))

connectDB().catch((err) => console.warn('[DB] Fallback mode:', err.message))

app.use('/api/auth', authRouter)
app.use('/api/tiktok', tiktokRouter)

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() })
})

app.get('/api/tasks/cooldown/status', authMiddleware, (req, res) => {
  const user = req.user
  if (user.isInCooldown && user.isInCooldown()) {
    res.json({
      inCooldown: true,
      remaining: user.getCooldownRemaining ? user.getCooldownRemaining() : 0,
      cooldownMinutes: user.cooldownMinutes || 5,
      totalBoosts: user.totalBoosts || 0,
    })
  } else {
    res.json({
      inCooldown: false,
      remaining: 0,
      cooldownMinutes: user.cooldownMinutes || 5,
      totalBoosts: user.totalBoosts || 0,
    })
  }
})

app.post('/api/tasks', authMiddleware, async (req, res) => {
  const user = req.user
  if (user.isInCooldown && user.isInCooldown()) {
    return res.status(429).json({
      error: 'يجب الانتظار قبل بدء عملية جديدة',
      cooldownRemaining: user.getCooldownRemaining ? user.getCooldownRemaining() : 0,
    })
  }

  const { videoUrl, taskType, limit, commentId, commentText } = req.body
  if (!videoUrl || !taskType) {
    return res.status(400).json({ error: 'بيانات غير كاملة' })
  }

  const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  res.json({
    success: true,
    taskId,
    message: 'تم بدء المهمة بنجاح',
    videoUrl,
    taskType,
    limit: limit || 50,
  })

  try {
    const result = await sendBoost(videoUrl, taskType, limit || 50, { commentId })
    console.log(`[Task ${taskId}] Result:`, result)
  } catch (err) {
    console.error(`[Task ${taskId}] Error:`, err.message)
  }
})

app.get('/api/tasks/:taskId/status', authMiddleware, (req, res) => {
  res.json({ status: 'running', accumulated: 0, finished: false })
})

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')))
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(__dirname, '../dist/index.html'))
    }
  })
}

export default app
