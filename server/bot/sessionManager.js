import { v4 as uuidv4 } from 'uuid'
import UserAgent from 'user-agents'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export class SessionManager {
  constructor() {
    this.sessions = []
    this.sessionsDir = path.join(__dirname, '../../sessions')
    this.ensureDir()
    this.loadSessions()
  }

  ensureDir() {
    if (!fs.existsSync(this.sessionsDir)) {
      fs.mkdirSync(this.sessionsDir, { recursive: true })
    }
  }

  loadSessions() {
    const files = fs.readdirSync(this.sessionsDir).filter((f) => f.endsWith('.json'))
    for (const file of files) {
      try {
        const data = JSON.parse(fs.readFileSync(path.join(this.sessionsDir, file), 'utf8'))
        this.sessions.push(data)
      } catch {}
    }
  }

  createSession({ name, provider = 'zefoy', proxy = null, userAgent = null, cookies = null }) {
    const session = {
      id: uuidv4(),
      name: name || `Session-${Date.now()}`,
      provider,
      proxy,
      userAgent: userAgent || new UserAgent().toString(),
      cookies: cookies || [],
      status: 'idle',
      createdAt: new Date().toISOString(),
      lastUsed: null,
      cloudflareValid: false,
      providerValid: false,
    }
    this.sessions.push(session)
    this.saveSession(session)
    return session
  }

  saveSession(session) {
    const filePath = path.join(this.sessionsDir, `${session.id}.json`)
    fs.writeFileSync(filePath, JSON.stringify(session, null, 2), 'utf8')
  }

  deleteSession(id) {
    const idx = this.sessions.findIndex((s) => s.id === id)
    if (idx === -1) return false
    const filePath = path.join(this.sessionsDir, `${id}.json`)
    try { fs.unlinkSync(filePath) } catch {}
    this.sessions.splice(idx, 1)
    return true
  }

  updateSession(id, updates) {
    const session = this.sessions.find((s) => s.id === id)
    if (!session) return null
    Object.assign(session, updates)
    this.saveSession(session)
    return session
  }

  getSession(id) {
    return this.sessions.find((s) => s.id === id)
  }

  getAllSessions() {
    return this.sessions
  }

  getRandomUserAgent() {
    return new UserAgent().toString()
  }
}
