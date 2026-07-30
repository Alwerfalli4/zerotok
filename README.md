# ZeroTok

منصة ويب احترافية لزيادة تفاعل TikTok — مع نظام تسجيل دخول، حسابات مستخدمين، مؤقت عمليات (Cooldown)، ولوحة تحكم كاملة.

## المميزات

- **نظام تسجيل دخول كامل** — يدوي (اسم + إيميل + كلمة مرور) أو Google OAuth
- **مؤقت عمليات (Cooldown)** — كل مستخدم ينتظر مدة قابلة للتخصيص بين كل عملية
- **حساب لكل مستخدم** — إحصائيات فردية، عدد العمليات، إعدادات شخصية
- **Dashboard كامل** مع إحصائيات ورسوم بيانية (Recharts)
- **إدارة المهام** — إنشاء، إيقاف، متابعة في الوقت الفعلي عبر WebSocket
- **إدارة البروكسي** — إضافة فردي/دفعة، اختبار، فلترة
- **إدارة الجلسات** — حفظ كوكيز Cloudflare والمزود
- **سجل نشاط** مباشر مع بحث وفلترة
- **إعدادات** قابلة للتخصيص
- **حل الكابتشا** — تلقائي أو يدوي عبر الموقع
- **تجاوز Cloudflare** تلقائيًا
- **Puppeteer Stealth** لتجنب الكشف
- واجهة عربية RTL بتصميم داكن احترافي (ألوان teal/cyan)

## التقنيات

- **Frontend**: React 18 + TypeScript + Vite + TailwindCSS + Lucide Icons + Recharts + Sonner + React Router
- **Backend**: Express + Socket.io + Puppeteer (Stealth) + MongoDB + Mongoose
- **Auth**: JWT + bcrypt + Passport.js (Google OAuth)
- **Real-time**: WebSocket للتحديثات الفورية

## التشغيل المحلي

```bash
# تثبيت الحزم
npm install

# تشغيل بيئة التطوير (الخادم + الواجهة معًا)
npm run dev

# بناء الواجهة للإنتاج
npm run build

# تشغيل الإنتاج
npm start
```

## متغيرات البيئة (.env)

```
PORT=3001
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/zerotok
JWT_SECRET=your_jwt_secret
JWT_EXPIRES=7d
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3001/api/auth/google/callback
CLIENT_URL=http://localhost:5173
SESSION_SECRET=your_session_secret
```

## النشر المجاني

### 1. MongoDB Atlas (قاعدة بيانات مجانية)
1. اذهب إلى [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. أنشئ حساب + Cluster مجاني (M0)
3. أنشئ Database User
4. احصل على Connection String
5. ضعه في `MONGODB_URI`

### 2. Render (استضافة مجانية)
1. اذهب إلى [render.com](https://render.com)
2. اربط حساب GitHub
3. اختر "New Web Service" → اختر المستودع
4. Render سيقرأ `render.yaml` تلقائيًا
5. أضف متغيرات البيئة في لوحة Render
6. الموقع سيعمل على `https://zerotok.onrender.com`

### 3. Google OAuth Setup
1. اذهب إلى [Google Cloud Console](https://console.cloud.google.com)
2. أنشئ مشروع جديد → فعّل Google+ API
3. أنشئ OAuth 2.0 Client ID
4. أضف Authorized redirect URI: `https://your-domain/api/auth/google/callback`
5. ضع `CLIENT_ID` و `CLIENT_SECRET` في متغيرات البيئة

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | تسجيل حساب جديد |
| POST | `/api/auth/login` | تسجيل الدخول |
| GET | `/api/auth/me` | بيانات المستخدم الحالي |
| POST | `/api/auth/logout` | تسجيل الخروج |
| GET | `/api/auth/google` | تسجيل الدخول بـ Google |
| PUT | `/api/auth/settings` | تحديث إعدادات المستخدم |
| GET | `/api/tasks` | جميع المهام |
| POST | `/api/tasks` | إنشاء مهمة (محمي + Cooldown) |
| POST | `/api/tasks/:id/stop` | إيقاف مهمة |
| GET | `/api/tasks/cooldown/status` | حالة المؤقت |
| GET | `/api/tasks/providers` | المزودين المتاحين |
| GET | `/api/proxies` | جميع البروكسي |
| GET | `/api/sessions` | جميع الجلسات |
| GET | `/api/stats` | إحصائيات شاملة |
| GET | `/api/logs` | سجل النشاط |
| GET | `/api/settings` | الإعدادات |

## الترخيص

MIT
