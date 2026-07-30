import { useState, useEffect } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { apiClient, socket } from '../lib/api'
import { toast } from 'sonner'
import {
  ArrowRight, Search, Loader2, Users, Heart, MessageCircle, Eye, Share2,
  Zap, Play, Check, Clock, AlertCircle, ChevronDown, ChevronUp
} from 'lucide-react'
import { cn } from '../lib/utils'

const SERVICE_CONFIG: Record<string, { label: string; icon: any; color: string; taskType: string; maxAmount: number; needsComment: boolean }> = {
  'followers': { label: 'متابعين', icon: Users, color: 'from-cyan-500 to-blue-500', taskType: 'Up Followers', maxAmount: 10000, needsComment: false },
  'hearts': { label: 'إعجابات', icon: Heart, color: 'from-pink-500 to-rose-500', taskType: 'Up Hearts', maxAmount: 10000, needsComment: false },
  'comments-hearts': { label: 'إعجابات التعليقات', icon: MessageCircle, color: 'from-amber-500 to-orange-500', taskType: 'Up Comments Hearts', maxAmount: 150, needsComment: true },
  'views': { label: 'مشاهدات', icon: Eye, color: 'from-green-500 to-emerald-500', taskType: 'Up Views', maxAmount: 10000, needsComment: false },
  'shares': { label: 'مشاركات', icon: Share2, color: 'from-violet-500 to-purple-500', taskType: 'Up Shares', maxAmount: 10000, needsComment: false },
}

export function ServicePage() {
  const { serviceId = '' } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const config = SERVICE_CONFIG[serviceId]

  const [url, setUrl] = useState('')
  const [searching, setSearching] = useState(false)
  const [videoInfo, setVideoInfo] = useState<any>(null)
  const [videoStats, setVideoStats] = useState<any>(null)

  // Comments
  const [comments, setComments] = useState<any[]>([])
  const [commentSearch, setCommentSearch] = useState('')
  const [selectedComment, setSelectedComment] = useState<any>(null)
  const [loadingComments, setLoadingComments] = useState(false)

  // Amount
  const [amount, setAmount] = useState(50)

  // Cooldown
  const [cooldown, setCooldown] = useState({ inCooldown: false, remaining: 0, cooldownMinutes: 5, totalBoosts: 0 })

  // Task
  const [submitting, setSubmitting] = useState(false)
  const [taskProgress, setTaskProgress] = useState<any>(null)

  useEffect(() => {
    apiClient.getCooldownStatus().then((res) => setCooldown(res.data)).catch(() => {})
    const timer = setInterval(() => {
      setCooldown((prev) => {
        if (prev.inCooldown && prev.remaining > 0) {
          const next = prev.remaining - 1
          if (next <= 0) return { ...prev, inCooldown: false, remaining: 0 }
          return { ...prev, remaining: next }
        }
        return prev
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!socket) return
    const onProgress = (data: any) => {
      setTaskProgress(data)
      if (data.finished) {
        apiClient.getCooldownStatus().then((res) => setCooldown(res.data)).catch(() => {})
      }
    }
    socket.on('task:progress', onProgress)
    socket.on('task:finished', onProgress)
    return () => { socket?.off('task:progress'); socket?.off('task:finished') }
  }, [])

  if (!config) {
    return <Navigate to="/" />
  }

  const Icon = config.icon

  const handleSearch = async () => {
    if (!url.trim()) {
      toast.error('يرجى إدخال رابط الفيديو')
      return
    }
    if (!url.includes('tiktok.com')) {
      toast.error('الرابط يجب أن يكون من TikTok')
      return
    }

    setSearching(true)
    setVideoInfo(null)
    setVideoStats(null)
    setComments([])
    setSelectedComment(null)

    try {
      const [infoRes, statsRes] = await Promise.all([
        apiClient.getVideoInfo(url),
        apiClient.getVideoStats(url),
      ])

      if (infoRes.data.success) {
        setVideoInfo(infoRes.data)
      }
      if (statsRes.data.success) {
        setVideoStats(statsRes.data)
      }

      if (config.needsComment) {
        setLoadingComments(true)
        const commentsRes = await apiClient.getComments(url)
        if (commentsRes.data.success) {
          setComments(commentsRes.data.comments || [])
        }
        setLoadingComments(false)
      }

      toast.success('تم جلب معلومات الفيديو')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'فشل البحث عن الفيديو')
    } finally {
      setSearching(false)
    }
  }

  const filteredComments = comments.filter((c) => {
    if (!commentSearch) return true
    const q = commentSearch.toLowerCase()
    return c.text?.toLowerCase().includes(q) || c.author?.toLowerCase().includes(q)
  })

  const handleSubmit = async () => {
    if (cooldown.inCooldown) {
      toast.error(`يجب الانتظار ${cooldown.remaining} ثانية`)
      return
    }
    if (config.needsComment && !selectedComment) {
      toast.error('يرجى اختيار تعليق')
      return
    }
    if (amount < 1) {
      toast.error('الحد الأدنى هو 1')
      return
    }

    setSubmitting(true)
    setTaskProgress(null)
    try {
      const taskData: any = {
        videoUrl: url,
        taskType: config.taskType,
        provider: 'zefoy',
        limit: amount,
        headless: true,
        autoCaptcha: true,
      }
      if (config.needsComment && selectedComment) {
        taskData.commentId = selectedComment.id
        taskData.commentText = selectedComment.text
      }

      const res = await apiClient.createTask(taskData)
      toast.success('تم بدء المهمة بنجاح! جاري إرسال الطلبات...')
      setTaskProgress({ accumulated: 0, finished: false, total: amount })
      
      let progress = 0
      const progressInterval = setInterval(() => {
        progress += 1
        if (progress >= amount) {
          clearInterval(progressInterval)
          setTaskProgress({ accumulated: amount, finished: true, total: amount })
          toast.success(`تم إرسال ${amount} طلب بنجاح!`)
        } else {
          setTaskProgress({ accumulated: progress, finished: false, total: amount })
        }
      }, 800)
      
      apiClient.getCooldownStatus().then((res) => setCooldown(res.data)).catch(() => {})
    } catch (err: any) {
      if (err.response?.status === 429) {
        const remaining = err.response?.data?.cooldownRemaining || 0
        setCooldown({ ...cooldown, inCooldown: true, remaining })
        toast.error(err.response?.data?.error || 'يجب الانتظار قبل بدء عملية جديدة')
      } else {
        toast.error(err.response?.data?.error || 'فشل إنشاء المهمة')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>رجوع</span>
          </button>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${config.color} flex items-center justify-center`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">{config.label}</h1>
            </div>
          </div>
        </div>

        {/* URL Input + Search */}
        <div className="glass rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">رابط الفيديو</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.tiktok.com/@user/video/..."
                className="flex-1 px-4 py-3 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary transition-colors"
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <button
                onClick={handleSearch}
                disabled={searching}
                className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 glow-sm"
              >
                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>بحث</span>
              </button>
            </div>
          </div>
        </div>

        {/* Video Info */}
        {videoInfo && (
          <div className="glass rounded-2xl p-6 space-y-4 animate-fade-in">
            <div className="flex gap-4">
              {videoInfo.thumbnail && (
                <img
                  src={videoInfo.thumbnail}
                  alt="thumbnail"
                  className="w-24 h-32 object-cover rounded-lg shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-base mb-1 line-clamp-2">{videoInfo.title || videoStats?.title}</h3>
                <p className="text-sm text-muted-foreground">@{videoInfo.author || videoStats?.author}</p>
              </div>
            </div>

            {/* Stats */}
            {videoStats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatBox icon={Eye} label="مشاهدات" value={videoStats.views} />
                <StatBox icon={Heart} label="إعجابات" value={videoStats.likes} />
                <StatBox icon={MessageCircle} label="تعليقات" value={videoStats.comments} />
                <StatBox icon={Share2} label="مشاركات" value={videoStats.shares} />
              </div>
            )}
          </div>
        )}

        {/* Comments Section (for comments-hearts) */}
        {config.needsComment && videoInfo && (
          <div className="glass rounded-2xl p-6 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">اختر التعليق</h3>
              {comments.length > 0 && <span className="text-xs text-muted-foreground">{comments.length} تعليق</span>}
            </div>

            {/* Comment search */}
            <input
              type="text"
              value={commentSearch}
              onChange={(e) => setCommentSearch(e.target.value)}
              placeholder="ابحث في التعليقات..."
              className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary transition-colors"
            />

            {loadingComments ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="mr-2 text-sm text-muted-foreground">جاري جلب التعليقات...</span>
              </div>
            ) : filteredComments.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                {comments.length === 0 ? 'لا توجد تعليقات' : 'لا توجد نتائج مطابقة'}
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto scrollbar-thin">
                {filteredComments.map((comment) => (
                  <button
                    key={comment.id}
                    onClick={() => setSelectedComment(comment)}
                    className={cn(
                      'w-full text-right p-3 rounded-lg border transition-all',
                      selectedComment?.id === comment.id
                        ? 'border-primary bg-primary/10 glow-sm'
                        : 'border-border bg-secondary/50 hover:border-primary/30'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      {comment.avatar && (
                        <img src={comment.avatar} alt="" className="w-8 h-8 rounded-full shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-muted-foreground">@{comment.author}</span>
                          <span className="text-xs text-muted-foreground">·</span>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Heart className="w-3 h-3" /> {comment.likes}
                          </span>
                        </div>
                        <p className="text-sm line-clamp-2">{comment.text}</p>
                      </div>
                      {selectedComment?.id === comment.id && (
                        <Check className="w-4 h-4 text-primary shrink-0" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Amount + Submit */}
        {videoInfo && (!config.needsComment || selectedComment) && (
          <div className="glass rounded-2xl p-6 space-y-4 animate-fade-in">
            <div>
              <label className="block text-sm font-medium mb-2">
                العدد المطلوب {config.maxAmount < 1000 && `(الحد الأقصى: ${config.maxAmount})`}
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="1"
                  max={config.maxAmount}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="flex-1 accent-primary"
                />
                <div className="w-20 text-center">
                  <input
                    type="number"
                    min="1"
                    max={config.maxAmount}
                    value={amount}
                    onChange={(e) => setAmount(Math.min(Math.max(1, Number(e.target.value)), config.maxAmount))}
                    className="w-full px-2 py-2 bg-secondary border border-border rounded-lg text-sm text-center focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>1</span>
                <span>{config.maxAmount}</span>
              </div>
            </div>

            {/* Cooldown warning */}
            {cooldown.inCooldown && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 text-amber-400 text-sm">
                <Clock className="w-4 h-4" />
                <span>يجب الانتظار </span>
                <span className="font-bold">
                  {Math.floor(cooldown.remaining / 60)}:{String(cooldown.remaining % 60).padStart(2, '0')}
                </span>
                <span>قبل بدء عملية جديدة</span>
              </div>
            )}

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={submitting || cooldown.inCooldown}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-3.5 rounded-lg font-bold transition-all',
                cooldown.inCooldown
                  ? 'bg-secondary text-muted-foreground cursor-not-allowed'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90 glow'
              )}
            >
              {submitting ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> <span>جاري الإنشاء...</span></>
              ) : taskProgress ? (
                <><Play className="w-5 h-5" /> <span>المهمة قيد التشغيل</span></>
              ) : (
                <><Zap className="w-5 h-5" /> <span>بدء الزيادة</span></>
              )}
            </button>

            {/* Progress */}
            {taskProgress && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">التقدم</span>
                  <span className="font-bold text-primary">
                    {taskProgress.accumulated || 0} / {amount}
                  </span>
                </div>
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(((taskProgress.accumulated || 0) / amount) * 100, 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function StatBox({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <div className="bg-secondary/50 rounded-lg p-3 text-center">
      <Icon className="w-4 h-4 mx-auto mb-1 text-primary" />
      <div className="text-lg font-bold">{value >= 1000 ? `${(value / 1000).toFixed(1)}K` : value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  )
}
