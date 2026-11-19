# نقشه راه جامع معماری و پیاده‌سازی پلتفرم «وکیل مالی» (Nuxt 4 + PostgreSQL + Drizzle ORM)

این سند به عنوان **قانون اساسی و نقشه راه ۸ فازه** پروژه `vakilemali2` تدوین شده است. هیچ کدی از پروژه قدیمی (Next.js / JS) به ارث برده نمی‌شود؛ صرفاً **محتوای دیتابیس** و **نیازمندی‌های کاربردی** با معماری Clean Architecture، تایپ‌سیفتی مطلق و استانداردهای Senior بازآفرینی می‌شوند.

---

## بخش صفر: قوانین قرمز و استانداردهای غیرقابل نقض پروژه (Engineering Constitution)

تمام فایل‌ها در هر ۸ فاز موظف به رعایت مطلق قوانین زیر هستند:

### ۱. معماری ۵ لایه‌ای (Clean Architecture)
1. **`app/domain/`**: منحصراً شامل اسکیماهای **Zod** و ثابت‌های دامنه. تمامی تایپ‌های TypeScript باید صرفاً با `z.infer<typeof Schema>` استخراج شوند. استفاده از `any`، تایپ‌های دستی موازی یا `as` غیرضروری ممنوع است.
2. **`app/core/`**: توابع خالص (Pure Functions) بدون وابستگی به Vue، Nitro، DOM یا دیتابیس (شامل: نرمال‌سازی ورودی، تبدیل تاریخ شمسی، پاک‌سازی HTML و استخراج فهرست مطالب، ساخت درخت دسته‌بندی و نظرات، تولید JSON-LD). باید قابلیت تست واحد (Unit Test) داشته باشند.
3. **`app/composables/`**: مدیریت State واکنشی، فراخوانی APIها با `$fetch` / `useFetch` / `useAsyncData` و کشینگ سمت کلاینت. استفاده از `useState` برای وضعیت‌های سراسری الزامی است.
4. **`app/components/`**: کامپوننت‌های **Pure Presentational** (فقط `defineProps` و `defineEmits`). فراخوانی مستقیم دیتابیس یا تغییر State سراسری درون کامپوننت‌های نمایشی ممنوع است.
5. **`server/`**: تمام روت‌های API، منطق دیتابیس Drizzle، احراز هویت JWT، پردازش فایل‌ها و میدلورهای ریدایرکت (کاملاً ایزوله از باندل کلاینت).

### ۲. سیستم طراحی متمرکز و ممنوعیت رنگ هاردکد (Design System Tokens)
- فایل `app/assets/css/main.css` تنها مرجع رنگ‌ها، فونت، سایه‌ها و شعاع‌هاست.
- **ممنوعیت مطلق**: استفاده از کلاس‌های رنگی هاردکد مثل `bg-[#1a2b4c]` یا `text-blue-600` یا `style="color: #..."` در کامپوننت‌ها، صفحات و نمودارها ممنوع است. همه جا از کلاس‌های متصل به `@theme` مانند `bg-primary`، `text-accent`، `bg-surface`، `border-border` و `text-destructive` استفاده شود.
- استایل‌های تایپوگرافی مقالات (`prose`) باید کاملاً بدون هک `!important` و در لایه‌های استاندارد Tailwind v4 پیاده‌سازی شوند.

### ۳. امنیت و کنترل داده
- **Zero Raw DB Exposure**: هیچ روتی در `server/api/` حق ندارد رکورد خام جدول دیتابیس را مستقیماً برگرداند. تمام خروجی‌ها باید از فیلتر توابع DTO (`server/utils/dto.ts`) عبور کنند تا فیلدهای حساس (ایمیل کاربران در نظرات عمومی، IP، یادداشت‌های ادمین و...) حذف شوند.
- **Server-Side Truth & Atomic SQL**: هرگونه تغییر در شمارنده‌ها (بازدید پست‌ها) یا عملیات چندجدولی (ذخیره پست + دسته‌بندی‌ها) باید درون `db.transaction` و با آپدیت اتمیک SQL (`sql\`${posts.viewCount} + 1\``) انجام شود.
- **Input Normalization**: تمام ورودی‌های متنی/عددی قبل از اعتبارسنجی Zod در مرز سرور و کلاینت باید توسط `normalizeInput` (تبدیل ارقام فارسی/عربی به انگلیسی، `trim()` و نرمال‌سازی `NFKC`) پردازش شوند.
- **Anti-DoS Rate Limiting**: محدودیت درخواست (لاگین، ثبت نظر، فرم تماس) باید روی کلید ترکیبی `IP + شناسه/مسیر` اعمال شود تا مهاجم نتواند حساب یا فرم را برای سایر کاربران مسدود کند.

### ۴. پایداری رابط کاربری (Failure-First & Zero CLS)
- هر بخش داده‌محور باید پیش از حالت موفق، سه وضعیت `isLoading` (اسکلتون هم‌اندازه برای `CLS = 0`)، `error` (با دکمه تلاش مجدد) و `empty` (وضعیت خالی شفاف) را پیاده‌سازی کند.
- بخش‌های اصلی صفحات درون `<NuxtErrorBoundary>` قرار گیرند.
- تمام فرم‌ها و دکمه‌های عملیاتی باید قفل `isSubmitting` (ممانعت از Double-Submit) داشته باشند.
- کپی کردن `props` با `watch` ممنوع است؛ فقط `computed` یا الگوی استاندارد `defineModel()` استفاده شود.
- تاریخ‌ها در دیتابیس به صورت `UTC` (`timestamptz`) ذخیره و برای نمایش یا محاسبه «بازدید امروز» دقیقاً بر اساس تایم‌زون **`Asia/Tehran`** تبدیل شوند.

### ۵. ساختار هدف پوشه‌های پروژه (`vakilemali2`)
vakilemali2/
├── app/
│   ├── assets/css/main.css
│   ├── components/
│   │   ├── ui/                  # کامپوننت‌های پایه (Button, Modal, Skeleton, Badge, Pagination)
│   │   ├── layout/              # TopBar, SiteHeader, MobileDrawer, SiteFooter, AdminBar
│   │   ├── blog/                # PostCard, PostsGrid, TableOfContents, LazyVideoEmbed.client.vue, PostSchemaScript
│   │   ├── cta/                 # ConsultationCta, FloatingCta.client.vue
│   │   ├── comments/            # CommentSection, CommentItem, CommentForm
│   │   ├── search/              # SearchOverlay.client.vue
│   │   └── admin/               # TiptapEditor.client.vue, MediaLibraryModal.client.vue, AnalyticsCharts.client.vue
│   ├── composables/             # useAuth, usePosts, useSearch, useToast, useShiftSelect
│   ├── core/                    # normalize, date, htmlProcessor, schemaOrg, treeBuilder, slugify
│   ├── domain/                  # auth, post, term, comment, media, contact, stats (فقط Zod + z.infer)
│   ├── layouts/                 # default.vue, admin.vue
│   ├── middleware/              # admin.ts, guest.ts
│   └── pages/
│       ├── index.vue
│       ├── login.vue
│       ├── about-us.vue
│       ├── contact.vue
│       ├── articles/index.vue
│       ├── [slug].vue
│       └── admin/
│           ├── statistics/index.vue
│           ├── statistics/list.vue
│           ├── posts/index.vue
│           ├── posts/[id].vue
│           ├── comments/index.vue
│           ├── terms/index.vue
│           └── inquiries/index.vue
├── backups/                     # خروجی بکاپ تولیدشده PostgreSQL
├── scripts/
│   └── mysql-to-pg-backup.ts    # اسکریپت انتقال و تولید فایل بکاپ SQL
├── server/
│   ├── api/
│   │   ├── auth/                # login.post.ts, logout.post.ts, session.get.ts
│   │   ├── posts/               # index.get.ts, home.get.ts, search.get.ts, [slug].get.ts, [id]/view.post.ts
│   │   ├── comments/            # index.get.ts, index.post.ts
│   │   ├── terms/               # index.get.ts
│   │   ├── contact/             # index.post.ts
│   │   └── admin/               # تمام اندپوینت‌های محافظت‌شده مدیریت
│   ├── db/
│   │   ├── index.ts
│   │   └── schema.ts
│   ├── middleware/
│   │   └── redirects.ts         # ریدایرکت‌های دائمی قدیمی و /?p=id
│   ├── routes/
│   │   ├── sitemap.xml.ts
│   │   └── robots.txt.ts
│   └── utils/                   # auth.ts, rateLimit.ts, dto.ts, sanitize.ts, tehranDate.ts, media.ts
├── drizzle.config.ts
├── nuxt.config.ts
├── tsconfig.json
└── Dockerfile

---

## فاز ۱: زیرساخت Nuxt 4، تایپ‌اسکریپت سخت‌گیرانه و سیستم طراحی متمرکز

### اهداف فاز
آماده‌سازی هسته پروژه Nuxt 4 بدون پوشه‌های اضافی استارتر، پیکربندی ابزارها با `pnpm`، تعریف تایپ‌اسکریپت Strict و ایجاد سیستم طراحی متمرکز در فایل اصلی CSS.

### گام‌های اجرایی
1. **پاک‌سازی و نصب وابستگی‌ها با `pnpm`:**
   - حذف پوشه اضافی `my-nuxt-app/` از ریشه پروژه در صورت عدم نیاز.
   - نصب پکیج‌های هسته:
     - Runtime: `drizzle-orm`, `postgres`, `zod`, `jose`, `cheerio`, `sharp`, `@tiptap/vue-3`, `@tiptap/starter-kit`, `@tiptap/extension-table`, `@tiptap/extension-table-row`, `@tiptap/extension-table-cell`, `@tiptap/extension-table-header`, `lucide-vue-next`, `echarts`, `vue-echarts`, `date-fns-jalali`.
     - Modules: `@nuxt/image`, `@nuxtjs/tailwindcss` یا پلاگین `@tailwindcss/vite` + `@tailwindcss/typography`.
     - Dev: `drizzle-kit`, `typescript`, `vitest`, `tsx`, `mysql2` (صرفاً جهت اسکریپت مهاجرت)، `@types/node`.
2. **پیکربندی `nuxt.config.ts` و `tsconfig.json`:**
   - فعال‌سازی `typescript: { strict: true, typeCheck: true }`.
   - تنظیم `app: { head: { htmlAttrs: { lang: 'fa', dir: 'rtl' } } }`.
   - تعریف `runtimeConfig` (محرمانه‌های `databaseUrl`، `adminPasswordHash`، `adminAuthSecret` در بخش سرور؛ `siteUrl: 'https://vakilemali.com'` و `lawyerPhone` در `public`).
   - پیکربندی `nitro.storage` برای کش و Rate Limit.
   - غیرفعال کردن `poweredBy` هدر امنیتی و تنظیم Security Headers.
3. **طراحی فایل مرجع تم `app/assets/css/main.css`:**
   - ایمپورت Tailwind v4 (`@import "tailwindcss";`) و `@plugin "@tailwindcss/typography";`.
   - تعریف متغیرهای پایه در `:root` (و `.dark` در صورت نیاز آینده با اولویت Light Mode برای تطابق با `color-scheme: light`):
     - رنگ‌های برند و کاربردی: `--background: #f9fafb`, `--surface: #ffffff`, `--foreground: #111827`, `--primary: #1a2b4c`, `--primary-light: #3f5fa7`, `--secondary: #14532d`, `--accent: #c5892f`, `--muted: #e5e7eb`, `--muted-foreground: #6b7280`, `--border: #e2e8f0`, `--destructive: #dc2626`, `--success: #16a34a`, `--warning: #d97706`.
     - توکن‌های چت/CTA برند (برای حذف رنگ‌های هاردکد پیام‌رسان‌ها و CTA از فایل کامپوننت‌ها): `--cta-eitaa-start`, `--cta-eitaa-end`, `--cta-whatsapp`, `--cta-telegram`.
     - توکن‌های فرم، سایه (`--shadow-card`, `--shadow-elevated`)، شعاع لبه (`--radius-sm` تا `--radius-2xl`) و فونت محلی `Vazir` (`public/fonts/Vazir-Medium.woff2`, `Vazir-Bold.woff2`).
   - نگاشت تمامی متغیرها در بلوک `@theme` برای تولید خودکار کلاس‌های Tailwind.
4. **پیاده‌سازی ابزارهای پایه `app/core/` و `app/domain/common.ts`:**
   - `app/core/normalize.ts`: تبدیل ارقام فارسی/عربی به انگلیسی، `NFKC` و `trim()`.
   - `app/core/date.ts`: تبدیل تاریخ به شمسی استاندارد (`Asia/Tehran`) با `Intl.DateTimeFormat` / `date-fns-jalali` و استخراج کلید روز `YYYY-MM-DD` به وقت تهران.
   - `app/domain/common.ts`: اسکیمای صفحه‌بندی، کلیدهای مرتب‌سازی و ساختار استاندارد خروجی/خطا.

### معیار پذیرش (Exit Criteria)
- دستور `pnpm exec nuxi typecheck` بدون هیچ خطایی اجرا شود.
- رندر صفحه تست با فونت وزیر، جهت `rtl` و استفاده از کلاس‌های توکن تم (`bg-primary`, `text-accent`, `bg-surface`) بدون رنگ هاردکد تایید شود.

---

## فاز ۲: معماری PostgreSQL با Drizzle ORM و اسکریپت بکاپ/مهاجرت از MySQL

### اهداف فاز
طراحی اسکیمای تمیز و رابطه‌ای PostgreSQL، پیاده‌سازی ایندکس‌های بهینه و نوشتن اسکریپت هوشمندی که دیتابیس MySQL قدیمی را به یک **فایل بکاپ کامل PostgreSQL (`.sql`)** تبدیل کند.

### گام‌های اجرایی
1. **طراحی اسکیمای Drizzle (`server/db/schema.ts`):**
   - تعریف Enumها با `pgEnum`:
     - `postStatusEnum`: `'published' | 'draft' | 'archived'`
     - `postTypeEnum`: `'post' | 'page'`
     - `commentStatusEnum`: `'pending' | 'approved' | 'spam'`
     - `inquiryStatusEnum`: `'new' | 'reviewed' | 'archived'`
   - جداول:
     - `posts`: `id (serial PK)`, `title (text)`, `slug (varchar 255 unique)`, `content (text)`, `excerpt (text)`, `thumbnail (varchar 500)`, `videoLink (text)`, `redirectUrl (varchar 500)`, `status`, `type`, `approved (boolean default false)`, `viewCount (integer default 0)`, `createdAt (timestamptz)`, `updatedAt (timestamptz)`.
     - `terms`: `id (serial PK)`, `name (varchar 255)`, `slug (varchar 255 unique)`, `parentId (integer FK -> terms.id onDelete: 'set null')`.
     - `postTerms`: `postId (FK -> posts.id cascade)`, `termId (FK -> terms.id cascade)` با کلید اصلی ترکیبی `(postId, termId)`.
     - `comments`: `id (serial PK)`, `postId (FK -> posts.id cascade)`, `parentId (integer FK -> comments.id cascade nullable)`, `authorName (varchar 255)`, `authorEmail (varchar 255 nullable)`, `authorIp (varchar 64 nullable)`, `content (text)`, `status (commentStatusEnum default 'pending')`, `createdAt (timestamptz)`.
     - `postViews`: `postId (FK -> posts.id cascade)`, `viewDate (date)`, `viewCount (integer default 0)` با کلید اصلی ترکیبی `(postId, viewDate)`.
     - `contactInquiries`: `id (serial PK)`, `name`, `phone`, `subject`, `message`, `ipAddress`, `status`, `createdAt (timestamptz)`.
   - تعریف ایندکس‌ها روی `posts(status, type, createdAt)`, `posts(viewCount)`, `comments(postId, status)`, `postViews(viewDate)`.
2. **تنظیم اتصال دیتابیس (`server/db/index.ts` و `drizzle.config.ts`):**
   - پیکربندی Pool امن PostgreSQL با `drizzle(pool, { schema })` و آماده کردن مایگریشن‌های اولیه Drizzle (`pnpm drizzle-kit generate`).
3. **اسکریپت مهاجرت و تولید فایل بکاپ PostgreSQL (`scripts/mysql-to-pg-backup.ts`):**
   - اتصال Read-Only به MySQL مبدا با متغیرهای `.env` (`SOURCE_MYSQL_*`).
   - **پاک‌سازی هوشمند داده‌های قدیمی پیش از خروجی:**
     - تبدیل `parent_id = 0` در `comments` به `NULL` و حذف ارجاعات یتیم (Orphaned Comments/Terms).
     - تبدیل `redirect_url = ''` به `NULL`.
     - نرمال‌سازی `thumbnail`: اطمینان از فرمت واحد `/uploads/...` و حذف دامنه‌های کامل قدیمی در صورت وجود.
     - نگاشت دقیق وضعیت نظرات (پشتیبانی از هر دو حالت قدیمی `status` رشته‌ای یا `approved` عددی).
     - Escape ایمن کاراکترهای خاص SQL (مثل `'`, `\n`, `\0` و Unicode فارسی) با فرمت استاندارد PostgreSQL Dollar-quoting یا `E'...'` بدون امکان SQL Injection در فایل بکاپ.
     - اعتبارسنجی تک‌تک رکوردها با اسکیماهای `app/domain/` و لاگ کردن رکوردهای ردشده یا اصلاح‌شده.
   - **تولید فایل بکاپ استاندارد (`backups/vakilemali_pg_backup_YYYYMMDD.sql`):**
     - شامل دستورات DDL ایجاد جداول و Enumها (یا `TRUNCATE ... RESTART IDENTITY CASCADE` در حالت داده خالص)، دستورات `INSERT` دسته‌ای (Batch Inserts) داخل بلاک `BEGIN; ... COMMIT;`.
     - در انتهای فایل بکاپ، اجرای الزامی:
       - `SELECT setval(pg_get_serial_sequence('posts', 'id'), COALESCE((SELECT MAX(id) FROM posts), 1));`
       - برای `terms` و `comments` نیز به همین ترتیب تا درج پست/نظر جدید در آینده دچار خطای Duplicate Primary Key نشود.
   - پشتیبانی از فلگ `--apply` برای اعمال مستقیم فایل روی PostgreSQL لوکال و راستی‌آزمایی تعداد ردیف‌ها.

### معیار پذیرش (Exit Criteria)
- اجرای اسکریپت روی دیتابیس MySQL با موفقیت فایل `backups/vakilemali_pg_backup_*.sql` را بسازد.
- بازیابی فایل `.sql` روی یک دیتابیس خالی PostgreSQL بدون هیچ خطای Syntax یا Constraint انجام شود و تعداد پست‌ها، ترم‌ها، نظرات و آمار بازدید روزانه با مبدا برابر باشد.

---

## فاز ۳: هسته امنیت، احراز هویت ادمین و Rate Limiter ضد DoS

### اهداف فاز
ایجاد لایه احراز هویت ایزوله در سرور، مدیریت Session به عنوان منبع واحد واکنشی در کلاینت و محافظت از مسیرهای ادمین و APIهای حساس.

### گام‌های اجرایی
1. **دامنه احراز هویت (`app/domain/auth.ts`):**
   - اسکیمای `LoginInputSchema` (رمز عبور، گزینه `rememberMe`) و `SessionSchema` (`authenticated: boolean`, `role: 'admin' | null`).
2. **سرویس‌های امنیتی سرور:**
   - `server/utils/auth.ts`: امضا و تایید توکن JWT با `jose` (`HS256`)، بررسی رمز عبور با مقایسه امن (`crypto.timingSafeEqual` یا هش `scrypt`)، تنظیم کوکی `httpOnly`, `sameSite: 'strict'`, `secure: process.env.NODE_ENV === 'production'`.
   - تابع گارد `requireAdmin(event)` که در خط اول تمام فایل‌های `server/api/admin/**` صدا زده می‌شود و در صورت عدم اعتبار، خطای `401 Unauthorized` برمی‌گرداند.
   - `server/utils/rateLimit.ts`: محدودیت نرخ درخواست مبتنی بر کلید ترکیبی `IP + شناسه/مسیر` با استفاده از حافظه کش Nitro (`useStorage('cache')`) جهت جلوگیری از Brute-Force بدون ایجاد امکان قفل کردن سیستم برای سایر کاربران.
3. **روت‌های API احراز هویت:**
   - `POST /api/auth/login` (همراه با Rate Limit روی IP + endpoint).
   - `POST /api/auth/logout` (پاک کردن کوکی).
   - `GET /api/auth/session` (خروجی DTO شامل `{ authenticated, role }`).
4. **مدیریت وضعیت واحد کلاینت و میدلورها:**
   - `app/composables/useAuth.ts`: مدیریت متمرکز وضعیت با `useState('auth-session')`؛ واکشی اولیه در SSR (پلاگین یا Middleware) و به‌روزرسانی مستقیم در `login()` و `logout()` (بدون `onMounted` پراکنده در Layout).
   - `app/middleware/admin.ts` و `app/middleware/guest.ts`: هدایت خودکار کاربران غیرمجاز به `/login` و کاربران لاگین‌شده از `/login` به `/admin/statistics`.
5. **صفحه ورود (`app/pages/login.vue`):**
   - پیاده‌سازی فرم با نرمال‌سازی ورودی، قفل `isSubmitting`، نمایش شفاف خطای Rate Limit یا رمز اشتباه و سوییچ «مرا به خاطر بسپار» (۳۰ روز در برابر ۲ ساعت).

### معیار پذیرش (Exit Criteria)
- فراخوانی هر روت `/api/admin/**` بدون کوکی معتبر، کد `401` برگرداند.
- پس از ۵ تلاش ناموفق از یک IP، محدودیت نرخ فعال شده و پیام خطای فارسی مناسب با کد `429` برگردد.
- ورود موفق، `AdminBar` را بدون رفرش صفحه در کل سایت فعال کند و خروج آن را فورا حذف نماید.

---

## فاز ۴: لایه دامنه، موتور سئو، ریدایرکت‌ها و APIهای عمومی ویترین

### اهداف فاز
پیاده‌سازی تمام منطق‌های تجاری خالص مقالات، پاک‌سازی HTML، تولید نقشه سایت، ریدایرکت‌های دائمی و APIهای فیلترشده عمومی.

### گام‌های اجرایی
1. **اسکیماهای Zod دامنه (`app/domain/`):**
   - `post.ts`: `PostCardDtoSchema`, `PostDetailDtoSchema`, `PostQuerySchema`.
   - `term.ts`: `TermPublicDtoSchema`, `TermTreeNodeSchema`.
   - `comment.ts`: `PublicCommentDtoSchema` (بدون فیلدهای حساس `authorEmail` و `authorIp`), `CreateCommentInputSchema`.
   - `contact.ts`: `CreateInquiryInputSchema` (اعتبارسنجی شماره موبایل ایران، نام و پیام).
2. **توابع خالص هسته (`app/core/`):**
   - `app/core/htmlProcessor.ts`:
     - پاک‌سازی دقیق HTML با Allowlist مشخص تگ‌ها و اتربیوت‌ها، حذف `on*` eventها و پروتکل‌های `javascript:` / `data:` / `vbscript:`.
     - تبدیل تگ‌های `<h1>` احتمالی داخل متن مقاله به `<h2>` (تضمین وجود تنها یک H1 در صفحه).
     - تزریق `id` یکتا به `h2` و `h3` و استخراج آرایه `TOC` (`{ id, text, level }`).
     - بسته‌بندی تگ‌های `<table>` درون `<div class="table-scroll-wrapper">` برای اسکرول تمیز در موبایل.
   - `app/core/schemaOrg.ts`: تولید ساختارهای `BlogPosting` و `LegalService` JSON-LD با داده‌های معتبر و آدرس‌های مطلق.
   - `app/core/treeBuilder.ts`: ساخت ساختار درختی تو در تو برای دیدگاه‌ها و دسته‌بندی‌ها در زمان $O(n)$.
3. **لایه DTO سرور (`server/utils/dto.ts`):**
   - توابع مبدل صریح که تضمین می‌کنند ایمیل‌ها، IPها و جزئیات مدیریتی هرگز به خروجی عمومی نشت نکنند.
4. **میدلور ریدایرکت‌ها و روت‌های سئو:**
   - `server/middleware/redirects.ts`:
     - پشتیبانی از لینک‌های کوتاه قدیمی وردپرس (`/?p=<id>` -> ریدایرکت `301` به `/<slug>`).
     - ریدایرکت‌های دائمی هاردکد شده قدیمی (`/مدارک-لازم-برای-انحصار-وراثت-و-مراحل-قا` و `/articles/مراحل-شکایت-چک-برگشتی`).
   - `server/routes/sitemap.xml.ts`: تولید داینامیک XML برای صفحات ثابت و تمام پست‌های `published` بدون `redirect_url` با کش سرور و هدر `application/xml`.
   - `server/routes/robots.txt.ts`: مجوز ایندکس کل سایت به جز `/admin/`, `/login`, `/*?*` و ارجاع به `sitemap.xml`.
5. **اندپوینت‌های عمومی (`server/api/`):**
   - `GET /api/posts/home`: برگرداندن ۱۲ مقاله آخر و ۱۲ مقاله پربازدید (فقط `published` و بدون `redirect_url`).
   - `GET /api/posts`: آرشیو صفحه‌بندی‌شده (۲۴ مورد در صفحه) با فیلتر دسته‌بندی (پشتیبانی از `category` به صورت `slug` یا `id` عددی برای سازگاری کامل با لینک‌های قدیمی) و مرتب‌سازی (`newest`, `popular`, `random`).
   - `GET /api/posts/search`: جستجوی صفحه‌بندی‌شده با اولویت‌بندی (اولویت ۱ تطابق در `title`، اولویت ۲ تطابق در `content` با `ILIKE` در PostgreSQL).
   - `GET /api/posts/[slug]`: واکشی مقاله + ترم‌ها + ۴ مقاله مرتبط (تکمیل خودکار با جدیدترین مقالات در صورت کمبود در دسته). در صورت وجود `redirect_url`، ارسال وضعیت ریدایرکت `301` در پاسخ/روت.
   - `POST /api/posts/[id]/view`: فیلتر ربات‌ها از User-Agent، نادیده گرفتن ادمین، جلوگیری از شمارش تکراری تا ۱۲ ساعت با کوکی `visited_posts` (حداکثر ۵۰ ID)، و اجرای تراکنش اتمیک برای `posts.viewCount + 1` و `INSERT ... ON CONFLICT DO UPDATE` روی `postViews` برای تاریخ امروزِ **`Asia/Tehran`**.
   - `GET /api/comments/post/[postId]` و `POST /api/comments`: دریافت درخت دیدگاه‌های `approved` و ثبت دیدگاه جدید (`status = 'pending'`) با Rate Limit روی `IP + postId`.
   - `POST /api/contact`: ثبت درخواست مشاوره در `contactInquiries` با Rate Limit و اعتبارسنجی Zod.
   - `GET /api/terms`: لیست عمومی دسته‌بندی‌ها.

### معیار پذیرش (Exit Criteria)
- تست واحد (Vitest) برای `htmlProcessor.ts`, `treeBuilder.ts` و `normalize.ts` با ۱۰۰٪ قبولی.
- تست اندپوینت‌های `sitemap.xml`، `robots.txt`، `/?p=<id>` و خروجی بدون نشت داده حساس در پاسخ APIها.

---

## فاز ۵: رابط کاربری عمومی مدرن، کامپوننت‌های تعاملی و صفحات ویترین

### اهداف فاز
بازطراحی و ساخت UI/UX حرفه‌ای، سریع و دسترس‌پذیر (Accessible) ویترین عمومی با تکیه بر کامپوننت‌های خالص نمایشی، اسکلتون‌های CLS=0 و نوار تبدیل (CTA).

### گام‌های اجرایی
1. **چیدمان عمومی (`app/layouts/default.vue`) و ناوبری:**
   - `<NuxtLoadingIndicator color="var(--accent)" />` به جای کتابخانه جانبی ProgressBar.
   - `AdminBar.vue`: نمایش شرطی از `useAuth()`، یافتن خودکار لینک ویرایش مقاله فعلی بر اساس پارامتر یا متای صفحه (بدون کوئری اضافی در هر ناوبری در صورت امکان، یا اندپوینت سبک)، لینک به بخش‌های پنل و دکمه خروج.
   - `TopBar.vue` + `SiteHeader.vue`: لوگو، منوی دسکتاپ، دکمه تماس مستقیم `0900 245 0090`، دکمه باز کردن جستجو و منوی کشویی موبایل (`MobileDrawer.vue` با قفل اسکرول تمیز).
   - `SiteFooter.vue`: فوتر منظم با دسترسی سریع به دسته‌های مهم حقوقی و راه‌های ارتباطی.
2. **کامپوننت‌های تخصصی ویترین (`app/components/`):**
   - `SearchOverlay.client.vue`: مودال جستجوی زنده با Debounce ۴۰۰ میلی‌ثانیه‌ای، کلید میانبر `ESC`، Infinite Scroll با `IntersectionObserver`، حالت‌های Skeleton، Empty و Not Found.
   - `PostCard.vue` و `PostsGridSlider.vue`: کارت مقاله با تصویر `1:1` بهینه‌شده (`<NuxtImg>` + Fallback SVG)، نمایش تگ دسته و تیتر ۲ خطی (`line-clamp-2`).
   - `LazyVideoEmbed.client.vue`: لود تنبل ویدیوی آپارات با `IntersectionObserver` و Placeholder هم‌اندازه (نسبت ۱۶:۹، `CLS = 0`) + اعتبارسنجی دامنه‌های مجاز (`aparat.com`) پیش از تزریق کد.
   - `ConsultationCta.vue` و `FloatingCta.client.vue`: نمایش پیام‌های تخصصی متناسب با دسته مقاله (`chek-bargashi`, `khanevade`, `amlak`, `ers`, `gharardad`, `jarayem`, `kar`, `tejarat`, `pezeshki`)؛ نوار شناور با اسکرول بالای ۱۵۰px، قابلیت بستن با ذخیره ۱ ساعته در `localStorage` و مخفی‌سازی خودکار در صفحات `/contact`, `/login`, `/admin/**`.
   - `CommentSection.vue`, `CommentItem.vue`, `CommentForm.vue`: ساختار درختی دیدگاه‌ها، فرم پاسخ درجا و قفل `isSubmitting`.
3. **صفحات عمومی (`app/pages/`):**
   - `index.vue`: بخش Hero، آمار اعتماد (+۱۳ سال، ۹۶٪، +۲۰۰۰)، ۹ کارت خدمات حقوقی متصل به `/articles?category=<slug>` (هماهنگ با دیتابیس!)، باکس تماس سریع، و دو بخش آخرین و پربازدیدترین مقالات در `<NuxtErrorBoundary>`.
   - `articles/index.vue`: آرشیو مقالات با Sync دوطرفه URL Query (`category`, `sort`, `page`)، دراپ‌داون دسته‌بندی قابل جستجو، اسکلتون هم‌اندازه هنگام تغییر فیلتر و Pagination.
   - `[slug].vue`: مدیریت سئوی متادیتا با `useSeoMeta` و `useHead` (Canonical، OpenGraph، Twitter، JSON-LD)، ریدایرکت ۳۰۰/۳۰۱ در سمت سرور قبل از رندر در صورت وجود `redirect_url`، فهرست مطالب، محتوای پاک‌سازی‌شده، تریگر ثبت بازدید سمت کلاینت، مقالات مرتبط و بخش دیدگاه‌ها.
   - `about-us.vue` و `contact.vue`: صفحه معرفی موسسه با Schema اختصاصی، و صفحه تماس با ما متصل به `POST /api/contact` واقعی (با وضعیت‌های Loading / Success / Error و دکمه کپی آدرس و نقشه تنبل).

### معیار پذیرش (Exit Criteria)
- نمره CLS در تمام صفحات عمومی نزدیک به `0` باشد.
- باز و بسته کردن جستجو، ثبت دیدگاه، ثبت فرم تماس و ریدایرکت‌های `redirect_url` و `/?p=id` بدون هیچ خطای Hydration در کنسول مرورگر کار کنند.

---

## فاز ۶: پنل مدیریت — داشبورد تحلیلی و سیستم گزارش بازدیدها

### اهداف فاز
پیاده‌سازی چیدمان پنل مدیریت و تبدیل نمودارها و جدول‌های آماری از Recharts به یک ساختار ماژولار در Nuxt 4 با محاسبات دقیق زمانی تهران.

### گام‌های اجرایی
1. **چیدمان پنل مدیریت (`app/layouts/admin.vue`):**
   - سایدبار و هدر ریسپانسیو مخصوص ادمین، لینک‌های ناوبری (داشبورد، لیست بازدیدها، نوشته‌ها، دیدگاه‌ها، دسته‌بندی‌ها، پیام‌های تماس، مشاهده سایت و خروج) و `<NuxtErrorBoundary>`.
2. **دامنه و اندپوینت‌های آمار (`app/domain/stats.ts` & `server/api/admin/stats/`):**
   - تعریف یک شرط ثابت و مرکزی در `server/utils/postFilters.ts` برای **«پست‌های اصلی منتشرشده»** (`status = 'published' AND type = 'post' AND redirectUrl IS NULL`).
   - `GET /api/admin/stats/overview`:
     - ۵ KPI اصلی (تعداد پست‌های اصلی، بازدید امروز به وقت `Asia/Tehran`، کل بازدیدها، دیدگاه‌های تاییدشده و در انتظار).
     - روند تولید محتوا بر اساس ماه‌های شمسی (`jYYYY-jMM`).
     - عملکرد دسته‌بندی‌ها (تعداد پست و مجموع بازدید).
     - لیست ۵ پست برتر در سه بازه (امروز، ۳۰ روز اخیر، کل دوران).
     - ۳ دیدگاه اخیر تاییدشده.
   - `GET /api/admin/stats/list`: فیلتر بازه زمانی (`today`, `yesterday`, `week`, `month`, `year` + بازه سفارشی شمسی `startDate` و `endDate` قابل تبدیل در سرور به تاریخ میلادی/تهران)، مجموع بازدید بازه، لیست پست‌های پربازدید بازه و سری زمانی روند ترافیک (۳۰ روز یا ۳۶۵ روز).
   - `GET /api/admin/stats/posts/[id]`: سری زمانی بازدید روزانه اختصاصی یک پست.
3. **کامپوننت‌های نمودار کلاینت (`app/components/admin/`):**
   - `TrafficAreaChart.client.vue` و `ContentTrendChart.client.vue` با `vue-echarts`؛ خواندن رنگ‌ها از `getComputedStyle(document.documentElement)` (توکن‌های `--primary` و `--accent`) و قالب‌بندی اعداد فارسی.
   - `PostChartModal.client.vue`: مودال نمودار اختصاصی هر پست.
4. **صفحات آماری (`app/pages/admin/statistics/index.vue` و `list.vue`):**
   - پیاده‌سازی کامل حالات Loading Skeleton، Error با Retry و Empty.

### معیار پذیرش (Exit Criteria)
- تطابق دقیق عدد «بازدید امروز» در داشبورد و لیست بازدیدها بر مبنای روز شمسی/تهران.
- تغییر بازه‌های زمانی و باز کردن نمودار اختصاصی پست‌ها بدون خطای SSR و بدون رنگ‌های هاردکد انجام شود.

---

## فاز ۷: پنل مدیریت — مدیریت نوشته‌ها (CMS)، ویرایشگر Tiptap و کتابخانه رسانه امن

### اهداف فاز
ساخت کامل‌ترین بخش مدیریتی پروژه (CRUD پست‌ها، ویرایش سریع، عملیات گروهی، ویرایشگر دوحالته Tiptap/HTML و آپلودر امن تصاویر با بهینه‌سازی خودکار).

### گام‌های اجرایی
1. **دامنه و اندپوینت‌های نوشته‌ها (`app/domain/postAdmin.ts` & `server/api/admin/posts/`):**
   - `GET /api/admin/posts`: جستجو در عنوان و محتوا با امتیازدهی تطابق عنوان، فیلتر وضعیت (`all | published | draft | archived`)، مرتب‌سازی، صفحه‌بندی ۱۵ تایی همراه با نام دسته‌بندی‌ها.
   - `GET /api/admin/posts/[id]`: دریافت کامل پست به همراه `categoryIds` و دیدگاه‌های مرتبط با آن پست.
   - `POST /api/admin/posts` و `PUT /api/admin/posts/[id]`:
     - اعتبارسنجی با Zod، یکتایی اسلاگ، مدیریت تراکنشی `posts` + `postTerms`.
     - **منطق هوشمند حفظ تاریخ (`Dirty-Checking`)**: در ویرایش، اگر هیچ فیلد محتوایی و دسته‌بندی تغییر نکرده باشد، آپدیت دیتابیس رد شود؛ همچنین `createdAt` هرگز دستکاری نشود و فقط در صورت تغییر واقعی `updatedAt` آپدیت گردد.
     - پاک‌سازی کش صفحه پست و لیست مقالات پس از هر تغییر.
   - `PATCH /api/admin/posts/[id]/quick-edit`: ویرایش سریع عنوان، اسلاگ، وضعیت و دسته‌بندی‌ها درون تراکنش.
   - `POST /api/admin/posts/bulk`: تغییر وضعیت یا حذف گروهی اتمیک.
   - `GET /api/admin/posts/search-targets`: جستجوی سریع مقالات برای فیلد `redirectUrl` با حداقل ۲ کاراکتر.
2. **سیستم کتابخانه رسانه و آپلود امن (`server/api/admin/media/` & `server/utils/media.ts`):**
   - `GET /api/admin/media/index.get.ts`: اسکن ایمن پوشه `public/uploads` (با محدودیت مسیر و ممانعت از Path Traversal) و مرتب‌سازی نزولی بر اساس زمان ساخت.
   - `POST /api/admin/media/upload.post.ts`:
     - بررسی احراز هویت و حجم حداکثر ۱۰ مگابایت.
     - **بررسی Magic Bytes بافر فایل** (عدم اکتفا به پسوند یا `Content-Type` ارسالی کلاینت؛ حذف SVG از آپلود عادی جهت جلوگیری از Stored XSS).
     - پردازش با `sharp`: چرخش خودکار EXIF، حذف متادیتای EXIF (حفظ حریم خصوصی و کاهش حجم)، تبدیل به فرمت بهینه `webp` (یا حفظ انیمیشن `gif`) و ذخیره در `public/uploads/YYYY/MM/<sanitized-slug>-<unique>.webp`.
3. **رابط کاربری CMS (`app/pages/admin/posts/` & `app/components/admin/`):**
   - `index.vue`: فیلتر وضعیت و جستجو، نوار عملیات گروهی، نمای جدولی در دسکتاپ + کارتی در موبایل و فرم `QuickEditRow.vue` درون‌خطی.
   - `[id].vue` (پشتیبانی یکپارچه از `new` و شناسه عددی):
     - هدر چسبان با دکمه‌های ذخیره/به‌روزرسانی (`isSubmitting` قفل‌شده)، حذف، و سوییچ تایید (`approved`).
     - هشدار جلوگیری از خروج تصادفی هنگام داشتن تغییرات ذخیره‌نشده (`onBeforeRouteLeave`).
     - تولید خودکار اسلاگ (حداکثر ۶۰ کاراکتر) صرفاً هنگام ایجاد پست جدید یا خالی بودن اسلاگ.
     - تب دوگانه محتوا: **کد HTML خام** + **ویرایشگر دیداری `TiptapEditor.client.vue`** (با پشتیبانی کامل از RTL، هدینگ‌های H2-H4، لیست‌ها، نقل‌قول و جدول‌های تغییراندازه‌پذیر) با همگام‌سازی بدون لوپ بین دو تب.
     - باکس لینک کوتاه (`/?p=id`) با دکمه کپی، باکس ویدیو، خلاصه سئو با شمارنده ۱۶۰ کاراکتری.
     - سایدبار آکاردئونی: وضعیت و اسلاگ، جستجو و انتخاب دسته‌بندی‌ها، Autocomplete هدف ریدارکت، پیش‌نمایش و مودال انتخاب/آپلود تصویر (`MediaLibraryModal.client.vue`)، و لیست مدیریت سریع دیدگاه‌های همان پست.

### معیار پذیرش (Exit Criteria)
- ساخت، ویرایش کامل، ویرایش سریع، عملیات گروهی و حذف پست‌ها همگی با پاک‌سازی خودکار کش سمت کاربر نمایش داده شوند.
- آپلود فایل جعلی (مثلاً تغییر پسوند فایل اجرایی به `.jpg`) در سرور توسط لایه Magic-Byte/Sharp رد شود.

---

## فاز ۸: پنل مدیریت دیدگاه‌ها، دسته‌بندی‌ها، پیام‌ها و آماده‌سازی استقرار (QA & Production)

### اهداف فاز
تکمیل دو بخش باقی‌مانده مدیریت (دیدگاه‌ها و دسته‌بندی‌های درختی)، صفحه پیام‌های تماس، تست نهایی سیستم و بسته‌بندی Docker برای محیط عملیاتی.

### گام‌های اجرایی
1. **مدیریت دیدگاه‌ها (`server/api/admin/comments/` & `app/pages/admin/comments/index.vue`):**
   - لیست ۵۰ تایی در هر صفحه با فیلتر وضعیت (`all`, `pending`, `approved`, `spam`) و نمایش درختی تو در تو.
   - پیاده‌سازی Composable انتخاب بازه‌ای **`useShiftSelect`** (پشتیبانی از `Shift + Click` دقیق در جدول دسکتاپ).
   - عملیات گروهی تغییر وضعیت و حذف، مودال ویرایش جزئیات (`authorName`, `authorEmail`, `content`) و مودال ارسال پاسخ ادمین.
2. **مدیریت دسته‌بندی‌های درختی (`server/api/admin/terms/` & `app/pages/admin/terms/index.vue`):**
   - فرم چسبان ایجاد/ویرایش ترم با بررسی عدم ایجاد حلقه در والد (`parentId !== termId` و بررسی نیاکان در `core/treeBuilder.ts`).
   - حذف ایمن ترم: تبدیل `parentId` فرزندان به `NULL` در یک تراکنش پیش از حذف ترم.
   - مدیر پست‌های متصل به ترم (`PostTermManager.vue`): جستجو در پست‌ها، اتصال (`INSERT ON CONFLICT DO NOTHING`) و قطع اتصال هر پست از ترم انتخاب‌شده.
3. **مدیریت پیام‌های تماس (`app/pages/admin/inquiries/index.vue`):**
   - مشاهده درخواست‌های ثبت‌شده از صفحه `/contact` و تغییر وضعیت بررسی آن‌ها.
4. **بهینه‌سازی کش، تست جامع و استقرار (Docker & CI):**
   - تعریف سیاست کش Nitro (`defineCachedEventHandler` با باطل‌سازی هدفمند هنگام Mutation در ادمین برای صفحات مقالات و صفحه اصلی).
   - نوشتن تست‌های Vitest برای تمام توابع `app/core/` و تست‌های یکپارچه برای مسیرهای حساس API.
   - بررسی نهایی: `pnpm exec nuxi typecheck`، `pnpm build` بدون خطا و بررسی دستی تمام مسیرها در موبایل و دسکتاپ.
   - تهیه `Dockerfile` چندمرحله‌ای (`node:20-alpine` + `pnpm`) بهینه برای `.output/server/index.mjs` و `docker-compose.yml` شامل سرویس Nuxt، سرویس PostgreSQL 16 با Volume پایدار و Volume اختصاصی برای `/app/public/uploads`.

### معیار پذیرش نهایی پروژه (Definition of Done)
- صفر خطای TypeScript و Build (`pnpm build`).
- بازیابی کامل دیتابیس قدیمی با اسکریپت فاز ۲ و صحت نمایش تمام مقالات، دسته‌بندی‌ها، دیدگاه‌ها و ویدیوهای آپارات.
- عبور موفقیت‌آمیز از چک‌لیست امنیتی (عدم نشت اطلاعات در DTO، فعال بودن Rate Limit و محافظت کامل آپلود و رندر HTML).
