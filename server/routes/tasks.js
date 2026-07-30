import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import { User } from '../models/User.js'
import { isDBConnected } from '../db.js'

export const taskRouter = Router()

taskRouter.get('/', (req, res) => {
  const tm = req.app.locals.taskManager
  res.json(tm.getAllTasks())
})

taskRouter.get('/active', (req, res) => {
  const tm = req.app.locals.taskManager
  res.json(tm.getActiveTasks())
})

taskRouter.get('/stats', (req, res) => {
  const tm = req.app.locals.taskManager
  res.json(tm.getStats())
})

taskRouter.get('/providers', (req, res) => {
  const tm = req.app.locals.taskManager
  res.json(tm.getProviders())
})

taskRouter.get('/available-tasks', (req, res) => {
  const tm = req.app.locals.taskManager
  const provider = req.query.provider || 'zefoy'
  res.json({ provider, tasks: tm.getAvailableTasks(provider) })
})

taskRouter.post('/', authMiddleware, async (req, res) => {
  const tm = req.app.locals.taskManager
  try {
    if (req.user) {
      if (typeof req.user.isInCooldown === 'function' && req.user.isInCooldown()) {
        const remaining = typeof req.user.getCooldownRemaining === 'function' ? req.user.getCooldownRemaining() : 0
        return res.status(429).json({
          error: `يجب الانتظار ${remaining} ثانية قبل بدء عملية جديدة`,
          cooldownRemaining: remaining,
        })
      }
      req.body.userId = req.user._id || req.user.id
    }

    const task = await tm.createTask(req.body)

    if (req.user && isDBConnected()) {
      try {
        const user = await User.findById(req.user._id)
        if (user) {
          user.startCooldown()
          user.totalBoosts = (user.totalBoosts || 0) + 1
          await user.save()
        }
      } catch {}
    }

    res.json(task)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

taskRouter.post('/:id/stop', authMiddleware, (req, res) => {
  const tm = req.app.locals.taskManager
  const result = tm.stopTask(req.params.id)
  if (!result) return res.status(404).json({ error: 'Task not found' })
  res.json({ success: true })
})

taskRouter.get('/:id', (req, res) => {
  const tm = req.app.locals.taskManager
  const task = tm.getTask(req.params.id)
  if (!task) return res.status(404).json({ error: 'Task not found' })
  res.json(task)
})

taskRouter.post('/captcha/resolve', (req, res) => {
  const tm = req.app.locals.taskManager
  tm.resolveCaptcha(req.body.result || true)
  res.json({ success: true })
})

taskRouter.get('/cooldown/status', authMiddleware, async (req, res) => {
  try {
    if (req.user && isDBConnected()) {
      const user = await User.findById(req.user._id)
      if (user) {
        return res.json({
          inCooldown: user.isInCooldown(),
          remaining: user.getCooldownRemaining(),
          cooldownMinutes: user.cooldownMinutes,
          totalBoosts: user.totalBoosts || 0,
        })
      }
    }
    res.json({ inCooldown: false, remaining: 0, cooldownMinutes: 5, totalBoosts: 0 })
  } catch {
    res.json({ inCooldown: false, remaining: 0, cooldownMinutes: 5, totalBoosts: 0 })
  }
})
