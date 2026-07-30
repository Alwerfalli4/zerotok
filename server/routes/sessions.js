import { Router } from 'express'

export const sessionRouter = Router()

sessionRouter.get('/', (req, res) => {
  const sm = req.app.locals.sessionManager
  res.json(sm.getAllSessions())
})

sessionRouter.post('/', (req, res) => {
  const sm = req.app.locals.sessionManager
  const session = sm.createSession(req.body)
  res.json(session)
})

sessionRouter.get('/:id', (req, res) => {
  const sm = req.app.locals.sessionManager
  const session = sm.getSession(req.params.id)
  if (!session) return res.status(404).json({ error: 'Session not found' })
  res.json(session)
})

sessionRouter.patch('/:id', (req, res) => {
  const sm = req.app.locals.sessionManager
  const session = sm.updateSession(req.params.id, req.body)
  if (!session) return res.status(404).json({ error: 'Session not found' })
  res.json(session)
})

sessionRouter.delete('/:id', (req, res) => {
  const sm = req.app.locals.sessionManager
  const result = sm.deleteSession(req.params.id)
  if (!result) return res.status(404).json({ error: 'Session not found' })
  res.json({ success: true })
})
