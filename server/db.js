import mongoose from 'mongoose'

let isConnected = false

export async function connectDB() {
  if (isConnected) return

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/zerotok'

  try {
    mongoose.set('strictQuery', false)
    await mongoose.connect(uri)
    isConnected = true
    console.log('[DB] MongoDB connected successfully')
  } catch (err) {
    console.error('[DB] MongoDB connection error:', err.message)
    console.warn('[DB] Running in fallback mode (no database)')
    isConnected = false
  }
}

export function isDBConnected() {
  return isConnected && mongoose.connection.readyState === 1
}
