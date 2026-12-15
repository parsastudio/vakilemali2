export interface CategoryCtaCopy {
  title: string;
  sub: string;
  floatingHook: string;
}

export interface LegalServiceItem {
  title: string;
  slug: string;
  desc: string;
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

export function buildWhatsappHref(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, '');
  const e164 = digits.startsWith('0') ? `98${digits.slice(1)}` : digits;
  return `https://wa.me/${e164}`;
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
    desc: 'اقدام فوری برای توقیف اموال، ممنوع‌الخروجی و وصول وجه چک و سفته.',
  },
  {
    title: 'مهریه، طلاق و خانواده',
    slug: 'khanevade',
    desc: 'طلاق توافقی، مطالبه مهریه، نفقه و حضانت با کمترین تنش و زمان.',
  },
  {
    title: 'املاک و مستغلات',
    slug: 'amlak',
    desc: 'دعاوی خلع ید، الزام به تنظیم سند، تخلیه و مشکلات شهرداری و ثبتی.',
  },
  {
    title: 'ارث و انحصار وراثت',
    slug: 'ers',
    desc: 'تقسیم ترکه، تحریر ترکه و حل اختلاف بین وراث در کوتاه‌ترین زمان.',
  },
  {
    title: 'قراردادها و تعهدات',
    slug: 'gharardad',
    desc: 'تنظیم تخصصی قراردادهای مشارکت، پیمانکاری و فسخ قراردادهای معیوب.',
  },
  {
    title: 'جرایم کیفری و شکایات',
    slug: 'jarayem',
    desc: 'دفاع در پرونده‌های کلاهبرداری، خیانت در امانت، سرقت و فروش مال غیر.',
  },
  {
    title: 'قانون کار و تأمین اجتماعی',
    slug: 'kar',
    desc: 'پیگیری مطالبات کارگر و کارفرما، سنوات، عیدی و دعاوی اداره کار.',
  },
  {
    title: 'شرکت‌ها و حقوق تجارت',
    slug: 'tejarat',
    desc: 'ثبت شرکت، ورشکستگی، دعاوی تجاری و تنظیم اساسنامه‌های شرکتی.',
  },
  {
    title: 'قصور و اشتباهات پزشکی',
    slug: 'pezeshki',
    desc: 'پیگیری پرونده‌های قصور پزشکی، دریافت دیه و خسارت از کادر درمان.',
  },
];

const CTA_COPY_MAP: Record<string, CategoryCtaCopy> = {
  'chek-bargashi': {
    title: 'چک برگشتی دارید؟ قبل از انتقال اموال اقدام کنید',
    sub: 'هر ساعت تاخیر یعنی شانس کمتر برای وصول پول. همین حالا مدارک چک را بفرستید تا دستور توقیف اموال را بررسی کنیم.',
    floatingHook: 'چک برگشتی دارید؟',
  },
  khanevade: {
    title: 'پرونده خانواده؛ جای هیچ آزمون و خطایی نیست',
    sub: 'یک توافق اشتباه در طلاق یا مهریه قابل جبران نیست. قبل از امضای هر برگه‌ای، اجازه دهید شرایط را بررسی کنیم.',
    floatingHook: 'تصمیم طلاق یا مهریه؟',
  },
  amlak: {
    title: 'خطر کلاهبرداری در پرونده ملکی را جدی بگیرید',
    sub: 'سرمایه یک عمر زندگی‌تان را ریسک نکنید. قرارداد شما باید بند به بند توسط وکیل بررسی شود تا راه کلاهبرداری بسته شود.',
    floatingHook: 'مشکل ملکی یا تخلیه؟',
  },
  ers: {
    title: 'تقسیم ارث بدون جنگ و دعوای خانوادگی',
    sub: 'اجازه ندهید اختلافات خانوادگی حق شما را ضایع کند. محاسبه دقیق سهم‌الارث و راهکار قانونی را از ما بخواهید.',
    floatingHook: 'اختلاف در تقسیم ارث؟',
  },
  gharardad: {
    title: 'فسخ قرارداد و دریافت خسارت سنگین',
    sub: 'اگر طرف مقابل به تعهدش عمل نکرده، قانون به شما حق فسخ و خسارت می‌دهد. متن قرارداد را بفرستید تا راهش را بگوییم.',
    floatingHook: 'طرف قرارداد تخلف کرده؟',
  },
  jarayem: {
    title: 'احضاریه دارید؟ خطر بازداشت وجود دارد',
    sub: 'در پرونده کیفری، «چه بگویید» و «چه نگویید» مرز بین آزادی و زندان است. قبل از کلانتری، استراتژی دفاع را بچینید.',
    floatingHook: 'احضاریه یا پرونده کیفری؟',
  },
  kar: {
    title: 'تمام حقوق معوقه خود را زنده کنید',
    sub: 'کارفرما حق ندارد ریالی از حق شما را نادیده بگیرد. وصول مطالبات، سنوات و عیدی تخصص ماست.',
    floatingHook: 'اخراج یا حقوق معوقه؟',
  },
  tejarat: {
    title: 'کسب‌وکارتان را بیمه حقوقی کنید',
    sub: 'تنظیم قراردادهای تجاری محکم یعنی آسودگی خیال. قبل از معامله، قرارداد را برای بررسی ارسال کنید.',
    floatingHook: 'مشاوره حقوق تجارت و شرکت‌ها',
  },
  pezeshki: {
    title: 'گرفتن دیه و خسارت قصور پزشکی',
    sub: 'اثبات تقصیر پزشک سخت است اما غیرممکن نیست. پرونده پزشکی را بفرستید تا درصد موفقیت را بگویم.',
    floatingHook: 'پرونده قصور پزشکی دارید؟',
  },
  default: {
    title: 'هنوز نگران نتیجه پرونده هستید؟',
    sub: 'هیچ‌چیز بدتر از بلاتکلیفی نیست. مدارک را بفرستید، بررسی می‌کنم و رک و راست به شما می‌گویم شانستان چقدر است.',
    floatingHook: 'مشکل حقوقی فوری دارید؟',
  },
};

export function getCategoryCtaCopy(categorySlug: string | null | undefined): CategoryCtaCopy {
  if (categorySlug && CTA_COPY_MAP[categorySlug]) {
    return CTA_COPY_MAP[categorySlug];
  }
  return CTA_COPY_MAP.default!;
}
