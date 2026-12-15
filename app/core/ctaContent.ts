import type { ContactSubject } from '~/domain/contact';
import type { CtaConfig, CtaMode, ResolvedCtaCopy } from '~/domain/cta';
import type { TermPublicDto } from '~/domain/term';

export interface CategoryCtaCopy extends ResolvedCtaCopy {
  floatingHook: string;
}

export const DEFAULT_CTA_SCOPE_NOTE =
  'پاسخگویی اولیه برای تشخیص مسیر قانونی پرونده است؛ مشاوره تخصصی کامل و مطالعه اسناد با تعیین وقت قبلی انجام می‌شود.';

export const CTA_MODE_OPTIONS: ReadonlyArray<{ value: CtaMode; label: string }> = [
  { value: 'auto', label: 'خودکار بر اساس دسته‌بندی' },
  { value: 'early_stage', label: 'ملایم / پیش‌نیاز (محاسبه و تقسیم)' },
  { value: 'general', label: 'عمومی دفتر (مقالات غیرمرتبط)' },
];

export interface LegalServiceItem {
  title: string;
  slug: string;
  desc: string;
  contactSubject: ContactSubject;
  immediateAction: string;
  requiredDocs: readonly string[];
}

export interface OfficeProcessStep {
  step: string;
  title: string;
  desc: string;
}

export interface OfficeFaqItem {
  question: string;
  answer: string;
}

export const OFFICE_ADDRESS =
  'تهران، خیابان شریعتی، خروجی همت، روبروی پارک کوروش، نبش پیروز، ساختمان شریعتی، طبقه همکف، واحد ۴';

export const OFFICE_COORDINATES = {
  lat: 35.749076,
  lng: 51.449377,
} as const;

export const OFFICE_MAP_EMBED_URL =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d259.00305089569133!2d51.44937662468776!3d35.749075571971765!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3f8e040a5967f983%3A0x13f7ad187a22d3a5!2z2LPYp9iu2KrZhdin2YYg2b7Ysti02qnYp9mGINi02LHbjNi52KrbjA!5e1!3m2!1sfa!2sus!4v1765373414141!5m2!1sfa!2sus';

export const OFFICE_MAP_LINKS = [
  {
    id: 'neshan',
    label: 'مسیریابی با نشان',
    href: `https://nshn.ir?lat=${OFFICE_COORDINATES.lat}&lng=${OFFICE_COORDINATES.lng}`,
  },
  {
    id: 'balad',
    label: 'مسیریابی با بلد',
    href: `https://balad.ir/location?latitude=${OFFICE_COORDINATES.lat}&longitude=${OFFICE_COORDINATES.lng}&zoom=16.5`,
  },
  {
    id: 'google',
    label: 'گوگل‌مپ',
    href: `https://www.google.com/maps/search/?api=1&query=${OFFICE_COORDINATES.lat},${OFFICE_COORDINATES.lng}`,
  },
] as const;

export const PUBLIC_NAV_LINKS = [
  { href: '/', label: 'صفحه اصلی' },
  { href: '/articles', label: 'مقالات و رویه‌ها' },
  { href: '/about-us', label: 'درباره دفتر' },
  { href: '/contact', label: 'درخواست مشاوره' },
] as const;

export function buildPhoneHref(phoneNumber: string): string {
  return `tel:${phoneNumber.replace(/\D/g, '')}`;
}

export function buildEitaaHref(eitaaId: string): string {
  return `https://eitaa.com/${eitaaId}`;
}

export function buildWhatsappHref(phoneNumber: string, prefillText?: string): string {
  const digits = phoneNumber.replace(/\D/g, '');
  const e164 = digits.startsWith('0') ? `98${digits.slice(1)}` : digits;
  const baseUrl = `https://wa.me/${e164}`;
  const cleanText = prefillText?.trim();
  return cleanText ? `${baseUrl}?text=${encodeURIComponent(cleanText)}` : baseUrl;
}

export function formatPhoneDisplay(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phoneNumber;
}

export const LEGAL_SERVICES: LegalServiceItem[] = [
  {
    title: 'چک برگشتی',
    slug: 'chek-bargashi',
    desc: 'اقدام فوری برای توقیف اموال، اجراییه مستقیم و وصول وجه چک و سفته.',
    contactSubject: 'check',
    immediateAction:
      'پیش از آنکه صادرکننده فرصت انتقال اموال را پیدا کند، گواهی عدم پرداخت را از بانک بگیرید و مسیر صدور اجراییه یا تامین خواسته را بررسی کنید.',
    requiredDocs: [
      'تصویر پشت و روی چک صیادی',
      'گواهی عدم پرداخت دارای کد رهگیری بانکی',
      'در صورت وجود، قرارداد یا رسید معامله پایه',
    ],
  },
  {
    title: 'مهریه، طلاق و خانواده',
    slug: 'khanevade',
    desc: 'طلاق توافقی، مطالبه مهریه، نفقه و حضانت با حفظ کامل حقوق قانونی.',
    contactSubject: 'family',
    immediateAction:
      'پیش از امضای هرگونه توافق‌نامه یا بذل مهریه در دفترخانه، شروط مالی و حقوقی آن را بررسی کنید تا حق قانونی شما از بین نرود.',
    requiredDocs: [
      'سند ازدواج یا رونوشت آن',
      'مدارک هویتی و ابلاغیه‌های احتمالی ثنا',
      'فهرست یا مستندات اموال در پرونده مهریه',
    ],
  },
  {
    title: 'املاک و مستغلات',
    slug: 'amlak',
    desc: 'دعاوی خلع ید، الزام به تنظیم سند، تخلیه و اختلافات ثبتی و شهرداری.',
    contactSubject: 'real-estate',
    immediateAction:
      'اصالت سند، کد رهگیری مبایعه‌نامه و وضعیت بازداشت یا رهن ملک را پیش از پرداخت وجه یا طرح دعوا به صورت دقیق استعلام و بررسی کنید.',
    requiredDocs: [
      'سند مالکیت یا مبایعه‌نامه و قولنامه',
      'رسیدهای پرداخت وجه یا چک‌های معامله',
      'مستندات تحویل ملک، اظهارنامه یا اخطارهای قبلی',
    ],
  },
  {
    title: 'ارث و انحصار وراثت',
    slug: 'ers',
    desc: 'گواهی حصر وراثت، تحریر ترکه، تقسیم ارث و حل اختلافات وراث.',
    contactSubject: 'other',
    immediateAction:
      'اگر میان وراث اختلاف یا احتمال نقل‌وانتقال اموال متوفی وجود دارد، هم‌زمان با گواهی انحصار وراثت، درخواست مهروموم یا تحریر ترکه را بررسی کنید.',
    requiredDocs: [
      'گواهی فوت و شناسنامه و کارت ملی متوفی و وراث',
      'استشهادیه محضری و گواهی مالیات بر ارث (در صورت وجود)',
      'اسناد اموال یا حساب‌های بانکی متوفی',
    ],
  },
  {
    title: 'قراردادها و تعهدات',
    slug: 'gharardad',
    desc: 'تنظیم تخصصی قراردادهای مشارکت، پیمانکاری و فسخ قراردادهای معیوب.',
    contactSubject: 'contracts',
    immediateAction:
      'در صورت نقض تعهد طرف مقابل، پیش از ارسال پیام‌های غیررسمی یا فسخ شتاب‌زده، متن قرارداد و مهلت‌های اخطار قانونی را بررسی کنید.',
    requiredDocs: [
      'متن کامل قرارداد و الحاقیه‌ها یا متمم‌ها',
      'رسیدهای پرداخت، صورت‌جلسات یا مکاتبات رسمی',
      'مستندات تاخیر یا تخلف طرف قرارداد',
    ],
  },
  {
    title: 'جرایم کیفری و شکایات',
    slug: 'jarayem',
    desc: 'دفاع و پیگیری در پرونده‌های کلاهبرداری، خیانت در امانت و فروش مال غیر.',
    contactSubject: 'criminal',
    immediateAction:
      'در پرونده‌های کیفری، اولین اظهارات در کلانتری یا دادسرا سرنوشت پرونده را می‌سازد؛ پیش از حضور در جلسه دفاعیه، لایحه خود را دقیق تنظیم کنید.',
    requiredDocs: [
      'ابلاغیه ثنا یا متن شکواییه و احضاریه',
      'مدارک مالی، رسیدهای انتقال وجه و قراردادها',
      'استشهادیه یا مکاتبات و پیام‌های مستند مرتبط',
    ],
  },
  {
    title: 'قانون کار و تأمین اجتماعی',
    slug: 'kar',
    desc: 'پیگیری مطالبات کارگر و کارفرما، سنوات، عیدی و دعاوی اداره کار.',
    contactSubject: 'other',
    immediateAction:
      'در صورت قطع همکاری یا اخراج، برای ثبت دادخواست در سامانه روابط کار و ارائه مدارک اشتغال در مهلت مقرر اقدام کنید.',
    requiredDocs: [
      'قرارداد کار یا ابلاغ‌های شغلی',
      'فیش حقوقی، پرینت واریز بانکی یا سابقه بیمه تامین اجتماعی',
      'نامه پایان کار یا مستندات حضور و غیاب',
    ],
  },
  {
    title: 'شرکت‌ها و حقوق تجارت',
    slug: 'tejarat',
    desc: 'دعاوی تجاری، اختلافات شرکا، قراردادهای شرکتی و امور حقوقی کسب‌وکار.',
    contactSubject: 'contracts',
    immediateAction:
      'پیش از ورود به اختلافات شرکا یا امضای تعهدات سنگین تجاری، اختیارات مدیرعامل در روزنامه رسمی و ضمانت‌نامه‌ها را کنترل کنید.',
    requiredDocs: [
      'اساسنامه و آخرین آگهی تغییرات روزنامه رسمی',
      'قراردادهای تجاری، فاکتورها و اسناد تعهدآور',
      'صورت‌جلسات هیئت‌مدیره یا مجامع مرتبط',
    ],
  },
  {
    title: 'قصور و اشتباهات پزشکی',
    slug: 'pezeshki',
    desc: 'پیگیری پرونده‌های قصور پزشکی، کمیسیون تخصصی و مطالبه دیه و خسارت.',
    contactSubject: 'other',
    immediateAction:
      'پیش از از بین رفتن یا تغییر مستندات، رونوشت کامل پرونده بالینی و خلاصه پرونده پزشکی خود را از مرکز درمانی دریافت کنید.',
    requiredDocs: [
      'پرونده بالینی، شرح عمل و خلاصه ترخیص بیمارستان',
      'نسخه‌ها، آزمایش‌ها و تصاویر پزشکی قبل و بعد از درمان',
      'رسیدهای پرداخت هزینه‌های درمانی و خسارت',
    ],
  },
];

export const OFFICE_PROCESS_STEPS: readonly OfficeProcessStep[] = [
  {
    step: '۰۱',
    title: 'شرح موضوع و ارسال مدارک',
    desc: 'موضوع خود را از طریق تماس تلفنی، پیام‌رسان ایتا/واتساپ یا فرم سایت مطرح کنید و در صورت امکان تصویر مدارک را بفرستید.',
  },
  {
    step: '۰۲',
    title: 'بررسی دقیق توسط شخص وکیل',
    desc: 'مستندات شما به صورت مستقیم توسط خانم مرضیه توانگر بررسی می‌شود تا زوایای حقوقی، ثبتی یا کیفری پرونده مشخص گردد.',
  },
  {
    step: '۰۳',
    title: 'اعلام مسیر قانونی و شرایط پیگیری',
    desc: 'پیش از هر قرارداد یا اقدام قضایی، راهکار عملی، میزان شانس و ریسک پرونده، زمان تقریبی و هزینه به روشنی به شما اعلام می‌شود.',
  },
];

export const OFFICE_FAQS: readonly OfficeFaqItem[] = [
  {
    question: 'پس از ثبت فرم یا ارسال پیام در ایتا و واتساپ چقدر زمان می‌برد تا پاسخ بگیرم؟',
    answer:
      'درخواست‌ها و پیام‌ها در ساعات کاری دفتر بررسی می‌شوند و معمولاً در همان روز یا حداکثر ظرف ۲۴ ساعت کاری جهت هماهنگی و ارائه راهنمایی با شما تماس گرفته می‌شود.',
  },
  {
    question: 'آیا اطلاعات و مدارکی که ارسال می‌کنم محرمانه می‌ماند؟',
    answer:
      'بله. حفظ اسرار موکلین و محرمانگی تمام اسناد، قراردادها و اطلاعات هویتی ارسال‌شده از اصول قطعی حرفه‌ای و قانونی وکالت است.',
  },
  {
    question: 'اگر در شهر دیگری غیر از تهران باشم امکان مشاوره یا پیگیری وجود دارد؟',
    answer:
      'بله. مشاوره و بررسی اولیه مدارک به‌صورت تلفنی و آنلاین (ایتا و واتساپ) برای سراسر کشور انجام می‌شود و در خصوص قبول وکالت نیز بر اساس نوع پرونده و مرجع صالح راهنمایی می‌شوید.',
  },
  {
    question: 'حق‌الوکاله و هزینه پیگیری پرونده چطور مشخص می‌شود؟',
    answer:
      'پس از بررسی دقیق مدارک و حجم کار پرونده، مبلغ و نحوه پرداخت حق‌الوکاله بر اساس توافق شفاف و پیش از امضای قرارداد رسمی وکالت اعلام می‌گردد تا هیچ ابهامی وجود نداشته باشد.',
  },
  {
    question: 'برای تماس یا مراجعه اولیه چه مدارکی همراه داشته باشم؟',
    answer:
      'داشتن اصل یا تصویر خوانای اسناد اصلی (چک، مبایعه‌نامه، قرارداد، سند ازدواج یا ابلاغیه ثنا) و نوشتن خلاصه‌ای از تاریخچه وقایع، دقت بررسی اولیه را چند برابر می‌کند.',
  },
];

function createCopyEntry(
  entry: Omit<ResolvedCtaCopy, 'scopeNote'> & { scopeNote?: string },
): CategoryCtaCopy {
  return {
    ...entry,
    floatingHook: entry.hook,
    scopeNote: entry.scopeNote ?? DEFAULT_CTA_SCOPE_NOTE,
  };
}

const CTA_COPY_MAP: Record<string, CategoryCtaCopy> = {
  'chek-bargashi': createCopyEntry({
    hook: 'ارزیابی مدارک چک و سفته',
    inlineTitle: 'اگر چک برگشتی یا چک تضمینی دارید، پیش از انتقال اموال اقدام کنید',
    inlineSub:
      'در ۲ تا ۳ خط وضعیت چک (صیادی یا قدیمی) و اینکه گواهی عدم پرداخت یا قرارداد پایه دارید را بنویسید تا مسیر فوری توقیف یا ابطال مشخص شود.',
    title: 'وضعیت چک یا سفته شما نیاز به تشخیص مسیر دقیق دارد',
    sub: 'انتخاب مسیر اشتباه (اجرای ثبت، تامین خواسته یا دعوای استرداد لاشه) زمان طلایی توقیف اموال را می‌سوزاند. خلاصه ماجرا و نوع مدارک را بفرستید تا امکان پیگیری ارزیابی شود.',
    whatsappText:
      'سلام خانم توانگر، برای بررسی اولیه موضوع چک/سفته پیام می‌دهم.\nنوع سند (چک صیادی/سفته/تضمینی):\nآیا گواهی عدم پرداخت یا قرارداد دارید؟\nخلاصه وضعیت:',
  }),
  khanevade: createCopyEntry({
    hook: 'ارزیابی پرونده مهریه و طلاق',
    inlineTitle: 'پیش از امضای توافق‌نامه یا بذل مهریه، آثار حقوقی آن را بررسی کنید',
    inlineSub:
      'وضعیت پرونده (مهریه، طلاق یا توقیف اموال/حقوق) را کوتاه بنویسید تا مسیر قانونی قابل اجرا به شما اعلام شود.',
    title: 'تصمیم‌گیری دقیق در دعاوی مهریه، طلاق و خانواده',
    sub: 'اگر ابلاغیه ثنا دریافت کرده‌اید یا قصد مطالبه مهریه و توقیف دارایی دارید، خلاصه شرایط و مدارک موجود را ارسال کنید تا پیش از اقدام، راهکار قانونی بررسی شود.',
    whatsappText:
      'سلام خانم توانگر، برای ارزیابی اولیه پرونده خانواده پیام می‌دهم.\nموضوع (مهریه/طلاق/حضانت):\nآیا پرونده در جریان یا ابلاغیه دارید؟\nخلاصه موضوع:',
  }),
  amlak: createCopyEntry({
    hook: 'بررسی اسناد و پرونده ملکی',
    inlineTitle: 'قبل از طرح دعوای خلع ید یا امضای مبایعه‌نامه ریسک سند را چک کنید',
    inlineSub:
      'نوع سند (تک‌برگ، قولنامه یا مشاع) و خلاصه اختلاف را بنویسید تا مشخص شود کدام دعوا (الزام به سند، خلع ید یا فسخ) قابل طرح است.',
    title: 'ارزیابی حقوقی دعاوی ملکی، ثبتی و قولنامه‌ای',
    sub: 'دعاوی ملکی با یک عنوان دادخواست اشتباه ماه‌ها در دادگاه متوقف می‌شوند. شرح مختصر معامله و وضعیت اسناد را ارسال کنید تا مسیر درست ارزیابی شود.',
    whatsappText:
      'سلام خانم توانگر، برای بررسی اولیه یک موضوع ملکی پیام می‌دهم.\nنوع سند (رسمی/قولنامه/مشاع):\nخلاصه اختلاف و وضعیت تحویل/پرداخت:',
  }),
  ers: createCopyEntry({
    hook: 'ارزیابی پرونده ارث و ترکه',
    inlineTitle: 'قصد فروش سهم‌الارث یا تقسیم ملک ورثه‌ای دارید؟',
    inlineSub:
      'اگر میان وراث اختلاف است یا هنوز انحصار وراثت و تقسیم انجام نشده، وضعیت وراث و اسناد را در چند خط بفرستید.',
    title: 'حفظ حقوق قانونی در فروش سهم‌الارث و تقسیم ترکه',
    sub: 'یک بند مبهم در مبایعه‌نامه ورثه‌ای یا نبود امضای یکی از وراث می‌تواند کل معامله را قفل کند. شرح وضعیت ترکه و مدارک موجود را برای ارزیابی اولیه ارسال کنید.',
    whatsappText:
      'سلام خانم توانگر، برای ارزیابی اولیه موضوع ارث/ملک ورثه‌ای پیام می‌دهم.\nآیا گواهی انحصار وراثت صادر شده؟\nآیا همه وراث موافق هستند؟\nخلاصه وضعیت:',
  }),
  gharardad: createCopyEntry({
    hook: 'بررسی اختلاف و فسخ قرارداد',
    inlineTitle: 'پیش از ارسال اظهارنامه فسخ یا مطالبه وجه التزام، متن قرارداد را بسنجید',
    inlineSub:
      'شرایط نقض تعهد طرف مقابل و اینکه قرارداد کتبی و رسید پرداخت دارید را کوتاه بنویسید تا مسیر مطالبه خسارت یا فسخ بررسی شود.',
    title: 'ارزیابی تخصصی تعهدات، وجه التزام و فسخ قرارداد',
    sub: 'شروع اشتباه در ارسال اظهارنامه می‌تواند حق فسخ یا خسارت قراردادی شما را از بین ببرد. خلاصه قرارداد و تخلف طرف مقابل را برای ارزیابی اولیه ارسال کنید.',
    whatsappText:
      'سلام خانم توانگر، درباره قرارداد/فسخ یا وجه التزام پیام می‌دهم.\nنوع قرارداد:\nآیا شرط داوری یا وجه التزام دارد؟\nخلاصه مشکل:',
  }),
  jarayem: createCopyEntry({
    hook: 'ارزیابی پرونده و ابلاغیه کیفری',
    inlineTitle: 'اگر ابلاغیه ثنا یا قرار احضار دریافت کرده‌اید، قبل از اولین جلسه اقدام کنید',
    inlineSub:
      'موضوع شکایت (کلاهبرداری، خیانت در امانت یا جرم مالی) و مرحله فعلی پرونده را کوتاه ارسال کنید.',
    title: 'دفاع مستند و دقیق در پرونده‌های کیفری و مالی',
    sub: 'اولین اظهارات در کلانتری و دادسرا مسیر پرونده کیفری را تعیین می‌کند. شرح مختصر اتهام یا شکایت و مستندات مالی خود را برای بررسی اولیه بفرستید.',
    whatsappText:
      'سلام خانم توانگر، برای بررسی اولیه یک پرونده کیفری پیام می‌دهم.\nمرحله پرونده (شکواییه/دادسرا/دادگاه):\nخلاصه موضوع و مدارک:',
  }),
  kar: createCopyEntry({
    hook: 'بررسی دعاوی کار و کارفرما',
    inlineTitle: 'درگیر اختلاف کارگر و کارفرما یا اعتراض به رای اداره کار هستید؟',
    inlineSub:
      'نوع قرارداد یا سابقه بیمه و موضوع اختلاف را کوتاه بنویسید تا مسیر پیگیری در هیئت‌های تشخیص و حل اختلاف بررسی شود.',
    title: 'ارزیابی دعاوی روابط کار، مطالبات معوقه و بیمه',
    sub: 'برای پیگیری مطالبات کارگر، دفاع کارفرما در حوادث یا اعتراض به آرای اداره کار، خلاصه وضعیت اشتغال و مدارک خود را ارسال کنید.',
    whatsappText:
      'سلام خانم توانگر، درباره پرونده اداره کار/تامین اجتماعی پیام می‌دهم.\nسمت شما (کارگر/کارفرما):\nخلاصه موضوع و مدارک:',
  }),
  tejarat: createCopyEntry({
    hook: 'پشتیبانی حقوقی شرکت‌ها و شرکا',
    inlineTitle: 'اختلاف با شریک تجاری یا قرارداد شرکتی نیاز به بررسی سریع دارد',
    inlineSub:
      'موضوع اختلاف شراکت یا قرارداد تجاری و اسناد رسمی موجود را در چند خط ارسال کنید تا مسیر قانونی مشخص شود.',
    title: 'حل اختلافات شرکا و پشتیبانی حقوقی امور تجاری',
    sub: 'از خروج قانونی از شراکت تا مطالبه اسناد و دعاوی تجاری، مستندات شرکتی و خلاصه اختلاف را بفرستید تا امکان پیگیری و راهکار اولیه بررسی شود.',
    whatsappText:
      'سلام خانم توانگر، درباره اختلاف تجاری/شراکت پیام می‌دهم.\nآیا قرارداد شراکت یا اساسنامه دارید؟\nخلاصه موضوع:',
  }),
  pezeshki: createCopyEntry({
    hook: 'بررسی پرونده قصور پزشکی',
    inlineTitle: 'پیش از اعتراض به نظر کمیسیون نظام پزشکی، مستندات بالینی را بررسی کنید',
    inlineSub:
      'مرحله فعلی پرونده (دادسرا، هیئت بدوی یا تجدیدنظر) و خلاصه عارضه یا رای صادره را بنویسید.',
    title: 'پیگیری تخصصی پرونده‌های قصور پزشکی و جبران خسارت',
    sub: 'تنظیم لایحه فنی روی آرای کمیسیون پزشکی نقش تعیین‌کننده در نتیجه پرونده دارد. خلاصه وضعیت پزشکی و مرحله پرونده را برای ارزیابی اولیه بفرستید.',
    whatsappText:
      'سلام خانم توانگر، درباره پرونده قصور پزشکی پیام می‌دهم.\nمرحله پرونده (شکایت اولیه/کمیسیون بدوی/تجدیدنظر):\nخلاصه وضعیت:',
  }),
  default: createCopyEntry({
    hook: 'ارزیابی اولیه مدارک و پرونده',
    inlineTitle: 'پرونده شما مشابه این موضوع است؟ پیش از اقدام، مدارک را بررسی کنید',
    inlineSub:
      'شرح کوتاه موضوع و مدارکی که در اختیار دارید را بفرستید تا مشخص شود پرونده از چه مسیر قانونی قابل پیگیری است.',
    title: 'ارزیابی اولیه مدارک و تشخیص مسیر قانونی پرونده',
    sub: 'پیش از ثبت دادخواست، امضای توافق‌نامه یا اقدام قضایی، خلاصه موضوع و مستندات خود را ارسال کنید تا امکان پیگیری و شرایط مشاوره تخصصی بررسی شود.',
    whatsappText:
      'سلام خانم توانگر، برای بررسی اولیه یک موضوع حقوقی پیام می‌دهم.\nموضوع پرونده:\nمدرک موجود:\nخلاصه ماجرا:',
  }),
};

export const EARLY_STAGE_CTA_DEFAULTS: CategoryCtaCopy = createCopyEntry({
  hook: 'بررسی اختلاف یا تقسیم ارث',
  inlineTitle: 'محاسبه را دیدید؛ آیا در تقسیم یا فروش اموال اختلاف دارید؟',
  inlineSub:
    'اگر وراث سر تقسیم همکاری نمی‌کنند یا سند رسمی به نام همه نیست، پیش از امضای هر قولنامه‌ای وضعیت پرونده را در ۲ خط بفرستید.',
  title: 'سهم‌الارث را حساب کردید؛ گام بعدی تقسیم یا فروش بی‌دردسر است',
  sub: 'بسیاری از پرونده‌های ارث به‌خاطر قولنامه اشتباه یا اختلاف وراث سال‌ها متوقف می‌شوند. اگر با ابهام یا مخالفت طرف مقابل روبه‌رو هستید، وضعیت را کوتاه بفرستید تا مسیر قانونی روشن شود.',
  whatsappText:
    'سلام خانم توانگر، درباره محاسبه و تقسیم ارث سوال حقوقی دارم.\nوضعیت وراث و اموال:\nاختلاف یا ابهام فعلی:',
});

export const GENERAL_OFFICE_CTA_DEFAULTS: CategoryCtaCopy = createCopyEntry({
  hook: 'ارزیابی پرونده مالی، ملکی و ارث',
  inlineTitle: 'درگیر پرونده مالی، چک، قرارداد، ملک یا ارث هستید؟',
  inlineSub:
    'اگر در خانواده یا کسب‌وکار خود موضوعی حقوقی دارید که نیازمند بررسی مدارک است، خلاصه آن را برای ارزیابی اولیه ارسال کنید.',
  title: 'پرونده مالی، ملکی، چک، قرارداد یا ارث دارید؟',
  sub: 'موسسه حقوقی وکیل مالی به سرپرستی مرضیه توانگر به‌صورت تخصصی در دعاوی مالی، ملکی، چک و سفته، قراردادها و ارث فعالیت می‌کند. برای بررسی اولیه، شرح کوتاه موضوع و مدارک را ارسال کنید.',
  whatsappText:
    'سلام خانم توانگر، برای بررسی اولیه یک پرونده حقوقی (چک / ملک / قرارداد / ارث) پیام می‌دهم.\nموضوع:\nمدرک موجود:',
});

export function getCategoryCtaCopy(categorySlug: string | null | undefined): CategoryCtaCopy {
  if (categorySlug && CTA_COPY_MAP[categorySlug]) {
    return CTA_COPY_MAP[categorySlug];
  }
  return CTA_COPY_MAP.default!;
}

export function resolveTermCtaSource(
  postTerms: ReadonlyArray<Pick<TermPublicDto, 'id' | 'slug' | 'parentId' | 'ctaConfig'>>,
  allTerms: ReadonlyArray<Pick<TermPublicDto, 'id' | 'slug' | 'parentId' | 'ctaConfig'>>,
): { ctaCategorySlug: string | null; categoryCtaConfig: CtaConfig | null } {
  if (postTerms.length === 0) {
    return { ctaCategorySlug: null, categoryCtaConfig: null };
  }

  const byId = new Map(allTerms.map((t) => [t.id, t]));
  const mergedConfig: CtaConfig = {};
  let resolvedSlug: string | null = null;

  for (const startTerm of postTerms) {
    const visited = new Set<number>();
    const chain: Array<Pick<TermPublicDto, 'id' | 'slug' | 'parentId' | 'ctaConfig'>> = [];
    let cursor: Pick<TermPublicDto, 'id' | 'slug' | 'parentId' | 'ctaConfig'> | undefined =
      byId.get(startTerm.id) ?? startTerm;

    while (cursor && !visited.has(cursor.id)) {
      visited.add(cursor.id);
      chain.push(cursor);
      cursor = cursor.parentId !== null ? byId.get(cursor.parentId) : undefined;
    }

    if (!resolvedSlug) {
      const matchedKnownSlug = chain.find((node) => Boolean(CTA_COPY_MAP[node.slug]));
      resolvedSlug = matchedKnownSlug?.slug ?? startTerm.slug;
    }

    for (let i = chain.length - 1; i >= 0; i--) {
      const cfg = chain[i]?.ctaConfig;
      if (cfg) {
        Object.assign(mergedConfig, cfg);
      }
    }

    if (Object.keys(mergedConfig).length > 0 || CTA_COPY_MAP[resolvedSlug]) {
      break;
    }
  }

  const hasConfig = Object.keys(mergedConfig).length > 0;
  return {
    ctaCategorySlug: resolvedSlug,
    categoryCtaConfig: hasConfig ? mergedConfig : null,
  };
}

function mergeCtaConfig(base: CategoryCtaCopy, override: CtaConfig | null | undefined): CtaConfig {
  if (!override) return { ...base };
  return {
    hook: override.hook || base.hook,
    inlineTitle: override.inlineTitle || base.inlineTitle,
    inlineSub: override.inlineSub || base.inlineSub,
    title: override.title || base.title,
    sub: override.sub || base.sub,
    whatsappText: override.whatsappText || base.whatsappText,
  };
}

export function resolveArticleCtaCopy(params: {
  ctaMode?: CtaMode;
  ctaOverride?: CtaConfig | null;
  categorySlug?: string | null;
  categoryCtaConfig?: CtaConfig | null;
  articleTitle?: string;
}): ResolvedCtaCopy {
  const mode = params.ctaMode ?? 'auto';
  const categoryBase = getCategoryCtaCopy(params.categorySlug);

  let modeBase: CategoryCtaCopy;
  if (mode === 'general') {
    modeBase = GENERAL_OFFICE_CTA_DEFAULTS;
  } else if (mode === 'early_stage') {
    modeBase = EARLY_STAGE_CTA_DEFAULTS;
  } else {
    const withTermConfig = mergeCtaConfig(categoryBase, params.categoryCtaConfig);
    modeBase = createCopyEntry({
      hook: withTermConfig.hook ?? categoryBase.hook,
      inlineTitle: withTermConfig.inlineTitle ?? categoryBase.inlineTitle,
      inlineSub: withTermConfig.inlineSub ?? categoryBase.inlineSub,
      title: withTermConfig.title ?? categoryBase.title,
      sub: withTermConfig.sub ?? categoryBase.sub,
      whatsappText: withTermConfig.whatsappText ?? categoryBase.whatsappText,
    });
  }

  const merged = mergeCtaConfig(modeBase, params.ctaOverride);
  const baseWhatsapp = merged.whatsappText ?? modeBase.whatsappText;
  const finalWhatsappText =
    params.articleTitle && !params.ctaOverride?.whatsappText
      ? `مطلب «${params.articleTitle}» را مطالعه کردم.\n${baseWhatsapp}`
      : baseWhatsapp;

  return {
    hook: merged.hook ?? modeBase.hook,
    inlineTitle: merged.inlineTitle ?? modeBase.inlineTitle,
    inlineSub: merged.inlineSub ?? modeBase.inlineSub,
    title: merged.title ?? modeBase.title,
    sub: merged.sub ?? modeBase.sub,
    whatsappText: finalWhatsappText,
    scopeNote: modeBase.scopeNote,
  };
}

export function buildCtaAiPromptPayload(params: {
  targetType: 'post' | 'term';
  targetTitle: string;
  categoryName?: string | null;
  currentEffective: ResolvedCtaCopy;
}): string {
  const seedJson: Required<CtaConfig> = {
    hook: params.currentEffective.hook,
    inlineTitle: params.currentEffective.inlineTitle,
    inlineSub: params.currentEffective.inlineSub,
    title: params.currentEffective.title,
    sub: params.currentEffective.sub,
    whatsappText: params.currentEffective.whatsappText,
  };

  return [
    `برای ${params.targetType === 'post' ? 'مقاله' : 'دسته‌بندی'} «${params.targetTitle}»${params.categoryName ? ` (دسته: ${params.categoryName})` : ''} در سایت حقوقی وکیل مالی (مرضیه توانگر، وکیل پایه یک) متن قیف تبدیل (CTA) را بازنویسی کن.`,
    '',
    'قوانین لحن (بسیار مهم):',
    '1. هرگز وعده «مشاوره کامل رایگان» یا «مشاوره تلفنی رایگان» نده.',
    '2. هدف فیلتر کردن لیدهای بی‌کیفیت و جذب افرادی است که پرونده واقعی و مدرک (چک، مبایعه‌نامه، ابلاغیه ثنا، سند) دارند.',
    '3. کاربر را تشویق به «ارسال ۲-۳ خط شرح موضوع و مدارک برای ارزیابی اولیه و تعیین وقت مشاوره تخصصی» کن.',
    '4. فقط یک آبجکت JSON خالص با کلیدهای زیر برگردان (hook حداکثر ۴۵ کاراکتر، inlineTitle حداکثر ۹۵ کاراکتر، inlineSub حداکثر ۲۰۰ کاراکتر، title حداکثر ۱۰۰ کاراکتر، sub حداکثر ۲۸۰ کاراکتر):',
    '',
    JSON.stringify(seedJson, null, 2),
  ].join('\n');
}

export interface StarArticleCtaPreset {
  id: string;
  label: string;
  config: Required<CtaConfig>;
}

export const STAR_ARTICLE_CTA_PRESETS: readonly StarArticleCtaPreset[] = [
  {
    id: 'guarantee-check-cancel',
    label: 'ابطال / استرداد چک تضمین شده',
    config: {
      hook: 'ارزیابی ابطال و استرداد چک تضمینی',
      inlineTitle: 'نگران به اجرا گذاشتن چک ضمانت یا سوءاستفاده از آن هستید؟',
      inlineSub:
        'در ۲ خط بنویسید آیا عبارت ضمانت در متن چک یا قرارداد قید شده و آیا گواهی عدم پرداخت یا ابلاغیه دارید تا امکان ابطال و استرداد لاشه بررسی شود.',
      title: 'پیش از آنکه چک تضمین به اجرا گذاشته شود، مسیر دفاعی را بررسی کنید',
      sub: 'ابطال و استرداد چک تضمینی نیازمند اثبات تضمینی‌بودن در قرارداد یا مکاتبات است. شرح معامله و وضعیت فعلی چک (صیادی یا قدیمی) را بفرستید تا امکان طرح دعوا ارزیابی شود.',
      whatsappText:
        'سلام خانم توانگر، درباره ابطال/استرداد چک تضمینی پیام می‌دهم.\nآیا قرارداد یا رسید بابت ضمانت دارید؟\nآیا چک برگشت خورده یا ابلاغیه آمده؟\nخلاصه ماجرا:',
    },
  },
  {
    id: 'inheritance-share-sale',
    label: 'فروش سهم‌الارث و ملک ورثه‌ای',
    config: {
      hook: 'بررسی فروش سهم‌الارث و ملک مشاع',
      inlineTitle: 'قصد خرید یا فروش سهم‌الارث قبل از تقسیم دارید؟',
      inlineSub:
        'تنظیم اشتباه مبایعه‌نامه ورثه‌ای یا نبود امضای یکی از وراث می‌تواند کل معامله را قفل کند. وضعیت انحصار وراثت و اسناد ملک را کوتاه بنویسید.',
      title: 'معامله امن و بی‌ریسک روی سهم‌الارث و املاک مشاع ورثه‌ای',
      sub: 'پیش از امضای قولنامه فروش سهم‌الارث یا اگر در انتقال سند و همکاری سایر وراث به مشکل خورده‌اید، وضعیت وراث و مستندات موجود را بفرستید تا مسیر قانونی و قراردادی بررسی شود.',
      whatsappText:
        'سلام خانم توانگر، درباره فروش سهم‌الارث/معامله ملک ورثه‌ای پیام می‌دهم.\nآیا گواهی انحصار وراثت صادر شده؟\nآیا خریدار یا سایر وراث اختلاف دارند؟\nخلاصه وضعیت:',
    },
  },
  {
    id: 'article-230-damages',
    label: 'وجه التزام و خسارت قرارداد (ماده ۲۳۰)',
    config: {
      hook: 'ارزیابی وجه التزام و فسخ قرارداد',
      inlineTitle: 'درگیر مطالبه یا تعدیل وجه التزام قراردادی هستید؟',
      inlineSub:
        'با توجه به رای وحدت رویه ماده ۲۳۰، متن دقیق بند خسارت و نحوه ارسال اظهارنامه سرنوشت دعوا را تغییر می‌دهد. خلاصه قرارداد را بفرستید.',
      title: 'محاسبه و مطالبه دقیق وجه التزام در قراردادهای مالی و ملکی',
      sub: 'چه خواهان دریافت خسارت تاخیر باشید و چه در معرض پرداخت وجه التزام سنگین، پیش از ثبت دادخواست یا لایحه دفاعیه، متن بند قرارداد و وضعیت انجام تعهدات را برای ارزیابی ارسال کنید.',
      whatsappText:
        'سلام خانم توانگر، درباره وجه التزام قراردادی (ماده ۲۳۰) پیام می‌دهم.\nموضوع قرارداد (ملک/مشارکت/پیمانکاری):\nطرف مقابل به کدام تعهد عمل نکرده؟\nمبلغ یا درصد وجه التزام:',
    },
  },
  {
    id: 'bounced-check-car-seizure',
    label: 'توقیف خودرو و اموال چک برگشتی',
    config: {
      hook: 'اقدام فوری توقیف اموال چک برگشتی',
      inlineTitle: 'گواهی عدم پرداخت چک دارید و نگران انتقال خودرو یا اموال بدهکار هستید؟',
      inlineSub:
        'انتخاب بین اجرای ثبت و دادگاه روی سرعت توقیف خودرو اثر مستقیم دارد. مبلغ چک و وضعیت صیادی آن را کوتاه بنویسید.',
      title: 'توقیف سریع خودرو و حساب‌های بدهکار در پرونده چک برگشتی',
      sub: 'تاخیر در ثبت درخواست تامین خواسته یا اجراییه ثبت فرصت انتقال اموال را به صادرکننده می‌دهد. تصویر یا مشخصات چک صیادی و گواهی عدم پرداخت را برای ارزیابی فوری بفرستید.',
      whatsappText:
        'سلام خانم توانگر، درباره توقیف خودرو/اموال بابت چک برگشتی پیام می‌دهم.\nآیا گواهی عدم پرداخت دارای کد رهگیری دارید؟\nمبلغ تقریبی چک:\nآیا اموالی از بدهکار می‌شناسید؟',
    },
  },
  {
    id: 'diya-or-mehriyeh-enforcement',
    label: 'جلب دیه / مهریه و توقیف حقوق',
    config: {
      hook: 'ارزیابی اجرای حکم دیه یا مهریه',
      inlineTitle: 'رای قطعی یا اجراییه دارید اما طرف مقابل از پرداخت طفره می‌رود؟',
      inlineSub:
        'شرایط توقیف حقوق، حساب یا صدور حکم جلب بر اساس نوع پرونده (دیه، مهریه یا ناشزه) متفاوت است. مرحله فعلی اجرای احکام را بنویسید.',
      title: 'پیگیری تخصصی وصول دیه، مهریه و توقیف حقوق و اموال',
      sub: 'اگر با ادعای اعسار، عدم پرداخت اقساط یا اختلاف بر سر توقیف حقوق بازنشستگی مواجه هستید، خلاصه حکم صادره و وضعیت پرونده را برای بررسی مسیر قانونی ارسال کنید.',
      whatsappText:
        'سلام خانم توانگر، درباره اجرای حکم دیه / مطالبه مهریه پیام می‌دهم.\nمرحله فعلی پرونده (دادگاه/اجرای احکام):\nآیا حکم قطعی یا برگ جلب/توقیف صادر شده؟\nخلاصه وضعیت:',
    },
  },
];
