import mongoose from 'mongoose'

const taskSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  videoUrl: {
    type: String,
    required: true,
  },
  taskType: {
    type: String,
    required: true,
    enum: ['Up Views', 'Up Hearts', 'Up Shares', 'Up Favorites', 'Up Comments Hearts', 'Up Live Views', 'Up Reposts'],
  },
  provider: {
    type: String,
    enum: ['zefoy', 'freer'],
    default: 'zefoy',
  },
  status: {
    type: String,
    enum: ['pending', 'running', 'completed', 'error', 'stopped'],
    default: 'pending',
  },
  accumulated: {
    type: Number,
    default: 0,
  },
  limit: {
    type: Number,
    default: 0,
  },
  error: {
    type: String,
    default: null,
  },
  startedAt: {
    type: Date,
    default: null,
  },
  endedAt: {
    type: Date,
    default: null,
  },
}, { timestamps: true })

export const Task = mongoose.model('Task', taskSchema)
