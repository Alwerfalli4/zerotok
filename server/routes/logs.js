import { Router } from 'express'

export const logRouter = Router()

logRouter.get('/', (req, res) => {
  const logger = req.app.locals.logger
  const filters = {
    level: req.query.level,
    taskId: req.query.taskId,
    search: req.query.search,
    limit: parseInt(req.query.limit) || 100,
  }
  res.json(logger.getLogs(filters))
})

logRouter.delete('/', (req, res) => {
  const logger = req.app.locals.logger
  logger.clear()
  res.json({ success: true })
})
