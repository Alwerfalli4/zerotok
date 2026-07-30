import { X, ShieldCheck } from 'lucide-react'
import { apiClient } from '../lib/api'
import { toast } from 'sonner'

interface CaptchaModalProps {
  data: { image: string } | null
  onClose: () => void
}

export function CaptchaModal({ data, onClose }: CaptchaModalProps) {
  if (!data) return null

  const handleResolve = async (result: boolean) => {
    await apiClient.resolveCaptcha(result)
    toast.success('تم حل الكابتشا')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="glass rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold">حل الكابتشا</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          تم اكتشاف كابتشا. يرجى حلها للمتابعة.
        </p>

        {data.image && (
          <div className="rounded-lg overflow-hidden border border-border mb-4 bg-white">
            <img src={`data:image/png;base64,${data.image}`} alt="Captcha" className="w-full" />
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={() => handleResolve(true)}
            className="flex-1 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            تم الحل
          </button>
          <button
            onClick={() => handleResolve(false)}
            className="flex-1 px-4 py-2.5 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-secondary/80 transition-colors"
          >
            تخطي
          </button>
        </div>
      </div>
    </div>
  )
}
