export const POST_STATUS_VALUES = ['published', 'draft', 'archived'] as const;
export const POST_TYPE_VALUES = ['post', 'page'] as const;
export const COMMENT_STATUS_VALUES = ['pending', 'approved', 'spam'] as const;
export const INQUIRY_STATUS_VALUES = ['new', 'reviewed', 'archived'] as const;
export const LEAD_QUALITY_VALUES = ['unrated', 'qualified', 'converted', 'low_quality'] as const;
export const CTA_MODE_VALUES = ['auto', 'early_stage', 'general'] as const;
export const CTA_VARIANT_VALUES = [...CTA_MODE_VALUES, 'custom'] as const;
export const STATIC_PAGE_KEY_VALUES = ['home', 'articles', 'about-us', 'contact', 'tools'] as const;
export const ANALYTICS_SOURCE_VALUES = ['google', 'social', 'referral', 'direct'] as const;
export const ANALYTICS_DEVICE_VALUES = ['mobile', 'desktop'] as const;
export const CTA_CHANNEL_VALUES = ['phone', 'eitaa', 'whatsapp', 'contact_form'] as const;
export const CTA_INTENT_ACTION_VALUES = [
  'modal_open',
  'phone_reveal',
  'contact_link_click',
  'form_start',
] as const;
export const CTA_PLACEMENT_VALUES = [
  'header',
  'footer',
  'mobile_drawer',
  'article_cta',
  'article_inline',
  'article_sidebar',
  'floating_cta',
  'home_hero',
  'home_bottom',
  'about_hero',
  'about_cta',
  'contact_page',
  'tool_page',
] as const;
export const CONTACT_SUBJECT_VALUES = [
  'check',
  'family',
  'real-estate',
  'contracts',
  'criminal',
  'other',
] as const;
