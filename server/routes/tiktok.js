import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import { getVideoInfo, getVideoStats, getComments } from '../services/tiktokService.js'

export const tiktokRouter = Router()

tiktokRouter.post('/video-info', authMiddleware, async (req, res) => {
  try {
    const { url } = req.body
    if (!url || !url.includes('tiktok.com')) {
      return res.status(400).json({ error: 'يرجى إدخال رابط TikTok صحيح' })
    }
    const result = await getVideoInfo(url)
    if (!result.success) {
      return res.status(400).json({ error: result.error })
    }
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: 'فشل جلب معلومات الفيديو' })
  }
})

tiktokRouter.post('/video-stats', authMiddleware, async (req, res) => {
  try {
    const { url } = req.body
    if (!url || !url.includes('tiktok.com')) {
      return res.status(400).json({ error: 'يرجى إدخال رابط TikTok صحيح' })
    }
    const result = await getVideoStats(url)
    if (!result.success) {
      return res.status(400).json({ error: result.error })
    }
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: 'فشل جلب إحصائيات الفيديو' })
  }
})

tiktokRouter.post('/comments', authMiddleware, async (req, res) => {
  try {
    const { url, search, limit } = req.body
    if (!url || !url.includes('tiktok.com')) {
      return res.status(400).json({ error: 'يرجى إدخال رابط TikTok صحيح' })
    }
    const result = await getComments(url, { search: search || '', limit: limit || 50 })
    if (!result.success) {
      return res.status(400).json({ error: result.error })
    }
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: 'فشل جلب التعليقات' })
  }
})
