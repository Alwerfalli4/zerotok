import express from 'express'
import http from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import session from 'express-session'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { taskRouter } from './routes/tasks.js'
import { proxyRouter } from './routes/proxies.js'
import { sessionRouter } from './routes/sessions.js'
import { statsRouter } from './routes/stats.js'
import { settingsRouter } from './routes/settings.js'
import { logRouter } from './routes/logs.js'
import { authRouter } from './routes/auth.js'
import { tiktokRouter } from './routes/tiktok.js'
import { TaskManager } from './bot/taskManager.js'
import { ProxyManager } from './bot/proxyManager.js'
import { SessionManager } from './bot/sessionManager.js'
import { ActivityLogger } from './utils/logger.js'
import { connectDB } from './db.js'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || '*', methods: ['GET', 'POST'], credentials: true },
})

const PORT = process.env.PORT || 3001

app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use(cookieParser())
app.use(session({
  secret: process.env.SESSION_SECRET || 'zerotok_session_secret',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: process.env.NODE_ENV === 'production', maxAge: 24 * 60 * 60 * 1000 },
}))

const logger = new ActivityLogger()
const proxyManager = new ProxyManager()
const sessionManager = new SessionManager()
const taskManager = new TaskManager(io, logger, proxyManager, sessionManager)

app.locals.io = io
app.locals.taskManager = taskManager
app.locals.proxyManager = proxyManager
app.locals.sessionManager = sessionManager
app.locals.logger = logger

connectDB().catch((err) => console.warn('[DB] Connection failed, running in fallback mode:', err.message))

io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`)
  socket.emit('connected', { status: 'ok' })

  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`)
  })
})

app.use('/api/auth', authRouter)
app.use('/api/tiktok', tiktokRouter)
app.use('/api/tasks', taskRouter)
app.use('/api/proxies', proxyRouter)
app.use('/api/sessions', sessionRouter)
app.use('/api/stats', statsRouter)
app.use('/api/settings', settingsRouter)
app.use('/api/logs', logRouter)

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    activeTasks: taskManager.getActiveTasks().length,
    totalTasks: taskManager.getTotalTasks(),
    timestamp: Date.now(),
  })
})

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')))
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/socket.io')) {
      res.sendFile(path.join(__dirname, '../dist/index.html'))
    }
  })
}

server.listen(PORT, () => {
  console.log(`\n  ╔══════════════════════════════════════╗`)
  console.log(`  ║   ZeroTok — Server Running              ║`)
  console.log(`  ║   Port: ${PORT}                           ║`)
  console.log(`  ║   http://localhost:${PORT}                ║`)
  console.log(`  ╚══════════════════════════════════════╝\n`)
})
