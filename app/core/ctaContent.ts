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
    title: 'پرونده چک برگشتی نیاز به اقدام به‌موقع دارد',
    sub: 'بررسی وضعیت چک صیادی، گواهی عدم پرداخت و امکان تامین خواسته برای توقیف اموال، مسیر وصول طلب شما را هموارتر می‌کند.',
    floatingHook: 'مشاوره تخصصی چک برگشتی',
  },
  khanevade: {
    title: 'تصمیم‌گیری آگاهانه در پرونده‌های خانواده',
    sub: 'پیش از امضای توافق‌نامه طلاق، مهریه یا حضانت، آثار حقوقی و مالی هر بند را با راهنمایی وکیل پایه یک بررسی کنید.',
    floatingHook: 'مشاوره پرونده خانواده',
  },
  amlak: {
    title: 'پیشگیری از ریسک‌های حقوقی در دعاوی ملکی',
    sub: 'مبایعه‌نامه، خلع ید یا الزام به تنظیم سند رسمی پیش از طرح دعوا نیاز به بررسی دقیق مستندات ثبتی و قراردادی دارد.',
    floatingHook: 'بررسی پرونده ملکی یا قرارداد',
  },
  ers: {
    title: 'انحصار وراثت و تقسیم ترکه با کمترین تنش',
    sub: 'محاسبه دقیق سهم‌الارث، تحریر ترکه و حل اختلافات وراث در چارچوب قانون، از فرسایش زمانی و مالی جلوگیری می‌کند.',
    floatingHook: 'راهنمای انحصار وراثت و ارث',
  },
  gharardad: {
    title: 'بررسی تخصصی تعهدات، فسخ و خسارت قرارداد',
    sub: 'متن قرارداد و مستندات عدم انجام تعهد طرف مقابل را ارسال کنید تا راهکار قانونی فسخ یا مطالبه خسارت مشخص شود.',
    floatingHook: 'بررسی متن و اختلاف قراردادی',
  },
  jarayem: {
    title: 'دفاع دقیق و مستند در پرونده‌های کیفری',
    sub: 'نحوه ارائه لایحه و اظهارات اولیه در دادسرا و مراجع قضایی تاثیر مستقیم بر سرنوشت پرونده دارد؛ پیش از اقدام مشورت کنید.',
    floatingHook: 'مشاوره تخصصی پرونده کیفری',
  },
  kar: {
    title: 'پیگیری قانونی مطالبات و حقوق معوقه کار',
    sub: 'بررسی قرارداد کار، حق بیمه، سنوات، عیدی و دفاع در هیئت‌های تشخیص و حل اختلاف اداره کار بر اساس مدارک شما.',
    floatingHook: 'مشاوره دعاوی کار و کارفرما',
  },
  tejarat: {
    title: 'پشتیبانی حقوقی برای شرکت‌ها و امور تجاری',
    sub: 'از تنظیم قراردادهای مشارکت و اساسنامه تا حل اختلافات تجاری، پیشگیری حقوقی کم‌هزینه‌تر از دادرسی طولانی است.',
    floatingHook: 'مشاوره حقوق تجارت و شرکت‌ها',
  },
  pezeshki: {
    title: 'پیگیری مستند پرونده‌های قصور و خسارت پزشکی',
    sub: 'مستندات درمانی و نظر کمیسیون‌های پزشکی را بررسی می‌کنیم تا مسیر مطالبه دیه و جبران خسارت به‌روشنی مشخص شود.',
    floatingHook: 'بررسی پرونده قصور پزشکی',
  },
  default: {
    title: 'نیاز به بررسی مدارک و مشورت حقوقی دارید؟',
    sub: 'شرح موضوع یا تصویر مدارک خود را ارسال کنید تا پس از بررسی اولیه، راهکار قانونی و مسیر پیش رو به‌شفافیت توضیح داده شود.',
    floatingHook: 'مشاوره حقوقی با وکیل پایه یک',
  },
};

export function getCategoryCtaCopy(categorySlug: string | null | undefined): CategoryCtaCopy {
  if (categorySlug && CTA_COPY_MAP[categorySlug]) {
    return CTA_COPY_MAP[categorySlug];
  }
  return CTA_COPY_MAP.default!;
}
