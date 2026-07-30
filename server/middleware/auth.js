import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'
import { isDBConnected } from '../db.js'

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret'

export async function authMiddleware(req, res, next) {
  try {
    const token = req.cookies?.token || req.headers.authorization?.replace('Bearer ', '')

    if (!token) {
      return res.status(401).json({ error: 'غير مصرح — يرجى تسجيل الدخول' })
    }

    const decoded = jwt.verify(token, JWT_SECRET)
    if (!decoded || !decoded.userId) {
      return res.status(401).json({ error: 'رمز غير صالح' })
    }

    if (isDBConnected()) {
      const user = await User.findById(decoded.userId)
      if (!user) {
        return res.status(401).json({ error: 'المستخدم غير موجود' })
      }
      req.user = user
    } else {
      req.user = {
        _id: decoded.userId,
        name: decoded.name || 'User',
        email: decoded.email || '',
        role: decoded.role || 'user',
        cooldownUntil: null,
        cooldownMinutes: 5,
        totalBoosts: 0,
        isInCooldown() { return false },
        getCooldownRemaining() { return 0 },
      }
    }

    next()
  } catch (err) {
    return res.status(401).json({ error: 'جلسة منتهية — يرجى تسجيل الدخول' })
  }
}

export function generateToken(user) {
  return jwt.sign(
    {
      userId: user._id || user.id,
      name: user.name,
      email: user.email,
      role: user.role || 'user',
    },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || '7d' }
  )
}

export async function optionalAuth(req, res, next) {
  try {
    const token = req.cookies?.token || req.headers.authorization?.replace('Bearer ', '')
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET)
      if (decoded) {
        if (isDBConnected()) {
          const user = await User.findById(decoded.userId)
          if (user) req.user = user
        } else {
          req.user = {
            _id: decoded.userId,
            name: decoded.name,
            email: decoded.email,
            role: decoded.role,
          }
        }
      }
    }
  } catch {}
  next()
}
