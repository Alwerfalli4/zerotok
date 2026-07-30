import { Router } from 'express'
import bcrypt from 'bcryptjs'
import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { User } from '../models/User.js'
import { generateToken } from '../middleware/auth.js'
import { isDBConnected } from '../db.js'

export const authRouter = Router()

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173'
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || ''
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || ''

if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
    clientID: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3001/api/auth/google/callback',
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      if (!isDBConnected()) return done(null, { profile })
      const email = profile.emails?.[0]?.value
      let user = await User.findOne({ email })
      if (!user) {
        user = await User.create({
          name: profile.displayName || email?.split('@')[0] || 'User',
          email: email || `${profile.id}@google.local`,
          googleId: profile.id,
          avatar: profile.photos?.[0]?.value || null,
          isVerified: true,
        })
      }
      return done(null, user)
    } catch (err) {
      return done(err, null)
    }
  }))

  passport.serializeUser((user, done) => done(null, user))
  passport.deserializeUser((user, done) => done(null, user))

  authRouter.use(passport.initialize())
  authRouter.use(passport.session())

  authRouter.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }))
  authRouter.get('/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: `${CLIENT_URL}/login?error=google_failed` }),
    (req, res) => {
      const user = req.user
      const token = generateToken(user)
      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      })
      res.redirect(`${CLIENT_URL}/auth/success?token=${token}`)
    }
  )
}

authRouter.post('/register', async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'جميع الحقول مطلوبة' })
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' })
    }

    if (confirmPassword !== undefined && confirmPassword !== password) {
      return res.status(400).json({ error: 'كلمتا المرور غير متطابقتين' })
    }

    if (isDBConnected()) {
      const existing = await User.findOne({ email: email.toLowerCase() })
      if (existing) {
        return res.status(409).json({ error: 'هذا البريد مسجل بالفعل' })
      }

      const user = await User.create({ name, email, password })
      const token = generateToken(user)
      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      })
      return res.json({ user: user.toJSON(), token })
    }

    const fallbackUser = { _id: `local-${Date.now()}`, name, email, role: 'user' }
    const token = generateToken(fallbackUser)
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    })
    return res.json({ user: fallbackUser, token })
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'هذا البريد مسجل بالفعل' })
    }
    return res.status(500).json({ error: 'فشل إنشاء الحساب' })
  }
})

authRouter.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: 'البريد وكلمة المرور مطلوبان' })
    }

    if (isDBConnected()) {
      const user = await User.findOne({ email: email.toLowerCase() })
      if (!user) {
        return res.status(401).json({ error: 'البريد أو كلمة المرور غير صحيحة' })
      }

      if (!user.password) {
        return res.status(401).json({ error: 'هذا الحساب مسجل عبر Google — استخدم زر Google' })
      }

      const isMatch = await user.comparePassword(password)
      if (!isMatch) {
        return res.status(401).json({ error: 'البريد أو كلمة المرور غير صحيحة' })
      }

      const token = generateToken(user)
      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      })
      return res.json({ user: user.toJSON(), token })
    }

    const fallbackUser = { _id: `local-${email}`, name: email.split('@')[0], email, role: 'user' }
    const token = generateToken(fallbackUser)
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    })
    return res.json({ user: fallbackUser, token })
  } catch (err) {
    return res.status(500).json({ error: 'فشل تسجيل الدخول' })
  }
})

authRouter.get('/me', async (req, res) => {
  try {
    const token = req.cookies?.token || req.headers.authorization?.replace('Bearer ', '')
    if (!token) return res.status(401).json({ error: 'غير مسجل' })

    const jwt = (await import('jsonwebtoken')).default
    const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret'
    const decoded = jwt.verify(token, JWT_SECRET)
    if (!decoded) return res.status(401).json({ error: 'رمز غير صالح' })

    if (isDBConnected()) {
      const user = await User.findById(decoded.userId)
      if (!user) return res.status(401).json({ error: 'المستخدم غير موجود' })
      return res.json({ user: user.toJSON() })
    }

    return res.json({
      user: {
        _id: decoded.userId,
        name: decoded.name,
        email: decoded.email,
        role: decoded.role,
      },
    })
  } catch {
    return res.status(401).json({ error: 'جلسة منتهية' })
  }
})

authRouter.post('/logout', (req, res) => {
  res.clearCookie('token')
  res.json({ success: true })
})

authRouter.put('/settings', async (req, res) => {
  try {
    const token = req.cookies?.token || req.headers.authorization?.replace('Bearer ', '')
    if (!token) return res.status(401).json({ error: 'غير مصرح' })

    const jwt = (await import('jsonwebtoken')).default
    const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret'
    const decoded = jwt.verify(token, JWT_SECRET)

    if (!isDBConnected()) return res.json({ success: true })

    const user = await User.findById(decoded.userId)
    if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' })

    if (req.body.cooldownMinutes !== undefined) {
      user.cooldownMinutes = Math.max(1, Math.min(60, req.body.cooldownMinutes))
    }
    if (req.body.name !== undefined) {
      user.name = req.body.name
    }

    await user.save()
    res.json({ user: user.toJSON() })
  } catch {
    res.status(500).json({ error: 'فشل تحديث الإعدادات' })
  }
})
