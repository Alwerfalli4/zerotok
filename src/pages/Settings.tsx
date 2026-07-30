import { useState, useEffect } from 'react'
import { Settings as SettingsIcon, Save, Globe, Eye, Zap, Clock } from 'lucide-react'
import { apiClient } from '../lib/api'
import { toast } from 'sonner'

export function Settings() {
  const [settings, setSettings] = useState<any>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const res = await apiClient.getSettings()
      setSettings(res.data)
    } catch {}
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await apiClient.updateSettings(settings)
      toast.success('تم حفظ الإعدادات')
    } catch {
      toast.error('فشل حفظ الإعدادات')
    } finally {
      setSaving(false)
    }
  }

  const update = (key: string, value: any) => {
    setSettings({ ...settings, [key]: value })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">الإعدادات</h2>
          <p className="text-sm text-muted-foreground mt-1">إعدادات المنصة الافتراضية</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors glow-sm disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>حفظ</span>
        </button>
      </div>

      <div className="glass rounded-xl p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium mb-2">
              <Globe className="w-4 h-4 text-primary" />
              المزود الافتراضي
            </label>
            <select
              value={settings.defaultProvider || 'zefoy'}
              onChange={(e) => update('defaultProvider', e.target.value)}
              className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
            >
              <option value="zefoy">Zefoy</option>
              <option value="freer">Freer</option>
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium mb-2">
              <Clock className="w-4 h-4 text-primary" />
              مهلة إعادة المحاولة (دقائق)
            </label>
            <input
              type="number"
              value={settings.retryTimeout || 1}
              onChange={(e) => update('retryTimeout', parseInt(e.target.value) || 1)}
              min={1}
              className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium mb-2">
              <Zap className="w-4 h-4 text-primary" />
              أقصى عدد مهام متزامنة
            </label>
            <input
              type="number"
              value={settings.maxConcurrentTasks || 5}
              onChange={(e) => update('maxConcurrentTasks', parseInt(e.target.value) || 5)}
              min={1}
              className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium mb-2">
              <SettingsIcon className="w-4 h-4 text-primary" />
              السمة
            </label>
            <select
              value={settings.theme || 'dark'}
              onChange={(e) => update('theme', e.target.value)}
              className="w-full px-4 py-2.5 bg-secondary border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
            >
              <option value="dark">داكن</option>
              <option value="light">فاتح</option>
            </select>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-border">
          <h3 className="text-sm font-medium">خيارات افتراضية</h3>

          <label className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg cursor-pointer">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm">وضع خفي (Headless)</span>
            </div>
            <input
              type="checkbox"
              checked={settings.defaultHeadless ?? true}
              onChange={(e) => update('defaultHeadless', e.target.checked)}
              className="w-4 h-4 rounded accent-primary"
            />
          </label>

          <label className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg cursor-pointer">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm">حل الكابتشا تلقائيًا</span>
            </div>
            <input
              type="checkbox"
              checked={settings.autoCaptcha ?? true}
              onChange={(e) => update('autoCaptcha', e.target.checked)}
              className="w-4 h-4 rounded accent-primary"
            />
          </label>
        </div>
      </div>

      <div className="glass rounded-xl p-6">
        <h3 className="font-semibold mb-4">معلومات المنصة</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <InfoCard label="الإصدار" value="1.0.0" />
          <InfoCard label="المزودين" value="Zefoy + Freer" />
          <InfoCard label="المنصات" value="Web + API" />
          <InfoCard label="التقنيات" value="Node + React" />
        </div>
      </div>
    </div>
  )
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 bg-secondary/50 rounded-lg">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm font-medium mt-1">{value}</div>
    </div>
  )
}
