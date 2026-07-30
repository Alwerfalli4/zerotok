import { v4 as uuidv4 } from 'uuid'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export class ActivityLogger {
  constructor() {
    this.logs = []
    this.maxLogs = 1000
    this.logFile = path.join(__dirname, '../../activity.log')
  }

  log(level, message, meta = {}) {
    const entry = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      level,
      message,
      ...meta,
    }
    this.logs.unshift(entry)
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(0, this.maxLogs)
    }

    const line = `[${entry.timestamp}] [${level.toUpperCase()}] ${message}${
      meta.taskId ? ` | task=${meta.taskId}` : ''
    }${meta.accumulated ? ` | +${meta.accumulated}` : ''}\n`

    fs.appendFileSync(this.logFile, line, 'utf8')
    return entry
  }

  info(msg, meta) { return this.log('info', msg, meta) }
  warn(msg, meta) { return this.log('warn', msg, meta) }
  error(msg, meta) { return this.log('error', msg, meta) }
  success(msg, meta) { return this.log('success', msg, meta) }

  getLogs(filters = {}) {
    let result = [...this.logs]
    if (filters.level) result = result.filter((l) => l.level === filters.level)
    if (filters.taskId) result = result.filter((l) => l.taskId === filters.taskId)
    if (filters.search) {
      const q = filters.search.toLowerCase()
      result = result.filter((l) => l.message.toLowerCase().includes(q))
    }
    const limit = filters.limit || 100
    return result.slice(0, limit)
  }

  clear() {
    this.logs = []
    try { fs.writeFileSync(this.logFile, '', 'utf8') } catch {}
  }
}
