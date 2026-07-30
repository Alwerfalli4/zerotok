import { Router } from 'express'

export const statsRouter = Router()

statsRouter.get('/', (req, res) => {
  const tm = req.app.locals.taskManager
  const pm = req.app.locals.proxyManager
  const sm = req.app.locals.sessionManager

  const taskStats = tm.getStats()
  const proxyStats = pm.getProxyStats()
  const sessions = sm.getAllSessions()

  res.json({
    tasks: taskStats,
    proxies: proxyStats,
    sessions: {
      total: sessions.length,
      active: sessions.filter((s) => s.status === 'active').length,
      idle: sessions.filter((s) => s.status === 'idle').length,
    },
    uptime: process.uptime(),
    timestamp: Date.now(),
  })
})
