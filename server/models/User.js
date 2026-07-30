import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    default: null,
  },
  googleId: {
    type: String,
    default: null,
  },
  avatar: {
    type: String,
    default: null,
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  cooldownUntil: {
    type: Date,
    default: null,
  },
  cooldownMinutes: {
    type: Number,
    default: 5,
  },
  totalBoosts: {
    type: Number,
    default: 0,
  },
  lastBoostAt: {
    type: Date,
    default: null,
  },
  tasks: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
  }],
}, { timestamps: true })

userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next()
  try {
    const salt = await bcrypt.genSalt(10)
    this.password = await bcrypt.hash(this.password, salt)
    next()
  } catch (err) {
    next(err)
  }
})

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false
  return bcrypt.compare(candidatePassword, this.password)
}

userSchema.methods.isInCooldown = function () {
  if (!this.cooldownUntil) return false
  return new Date() < this.cooldownUntil
}

userSchema.methods.getCooldownRemaining = function () {
  if (!this.cooldownUntil) return 0
  const diff = this.cooldownUntil.getTime() - Date.now()
  return diff > 0 ? Math.ceil(diff / 1000) : 0
}

userSchema.methods.startCooldown = function () {
  const until = new Date()
  until.setMinutes(until.getMinutes() + this.cooldownMinutes)
  this.cooldownUntil = until
  this.lastBoostAt = new Date()
  return this
}

userSchema.methods.toJSON = function () {
  const obj = this.toObject()
  delete obj.password
  return obj
}

export const User = mongoose.model('User', userSchema)
