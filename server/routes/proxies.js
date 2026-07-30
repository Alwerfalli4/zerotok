import { Router } from 'express'

export const proxyRouter = Router()

proxyRouter.get('/', (req, res) => {
  const pm = req.app.locals.proxyManager
  res.json(pm.getAllProxies())
})

proxyRouter.get('/stats', (req, res) => {
  const pm = req.app.locals.proxyManager
  res.json(pm.getProxyStats())
})

proxyRouter.post('/', (req, res) => {
  const pm = req.app.locals.proxyManager
  const { address } = req.body
  if (!address) return res.status(400).json({ error: 'Address required' })
  res.json(pm.addProxy(address))
})

proxyRouter.post('/batch', (req, res) => {
  const pm = req.app.locals.proxyManager
  const { addresses } = req.body
  if (!addresses || !Array.isArray(addresses)) {
    return res.status(400).json({ error: 'addresses array required' })
  }
  res.json(pm.addProxiesBatch(addresses))
})

proxyRouter.delete('/:id', (req, res) => {
  const pm = req.app.locals.proxyManager
  const result = pm.removeProxy(req.params.id)
  if (!result) return res.status(404).json({ error: 'Proxy not found' })
  res.json({ success: true })
})

proxyRouter.post('/:id/test', async (req, res) => {
  const pm = req.app.locals.proxyManager
  const proxy = pm.getAllProxies().find((p) => p.id === req.params.id)
  if (!proxy) return res.status(404).json({ error: 'Proxy not found' })
  const result = await pm.testProxy(proxy)
  res.json(result)
})

proxyRouter.post('/test-all', async (req, res) => {
  const pm = req.app.locals.proxyManager
  const results = await pm.testAllProxies()
  res.json(results)
})
