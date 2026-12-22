import {
  type AnyPgColumn,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import type { CtaConfig } from '~/domain/cta';
import {
  ANALYTICS_DEVICE_VALUES,
  ANALYTICS_SOURCE_VALUES,
  COMMENT_STATUS_VALUES,
  CTA_CHANNEL_VALUES,
  CTA_INTENT_ACTION_VALUES,
  CTA_MODE_VALUES,
  CTA_PLACEMENT_VALUES,
  CTA_VARIANT_VALUES,
  INQUIRY_STATUS_VALUES,
  LEAD_QUALITY_VALUES,
  POST_STATUS_VALUES,
  POST_TYPE_VALUES,
  STATIC_PAGE_KEY_VALUES,
} from '../../app/domain/enums';

export const postStatusEnum = pgEnum('post_status', POST_STATUS_VALUES);
export const postTypeEnum = pgEnum('post_type', POST_TYPE_VALUES);
export const commentStatusEnum = pgEnum('comment_status', COMMENT_STATUS_VALUES);
export const inquiryStatusEnum = pgEnum('inquiry_status', INQUIRY_STATUS_VALUES);
export const leadQualityEnum = pgEnum('lead_quality', LEAD_QUALITY_VALUES);
export const ctaModeEnum = pgEnum('cta_mode', CTA_MODE_VALUES);
export const ctaVariantEnum = pgEnum('cta_variant', CTA_VARIANT_VALUES);
export const pageKeyEnum = pgEnum('page_key', STATIC_PAGE_KEY_VALUES);
export const analyticsSourceEnum = pgEnum('analytics_source', ANALYTICS_SOURCE_VALUES);
export const analyticsDeviceEnum = pgEnum('analytics_device', ANALYTICS_DEVICE_VALUES);
export const ctaChannelEnum = pgEnum('cta_channel', CTA_CHANNEL_VALUES);
export const ctaIntentActionEnum = pgEnum('cta_intent_action', CTA_INTENT_ACTION_VALUES);
export const ctaPlacementEnum = pgEnum('cta_placement', CTA_PLACEMENT_VALUES);

export const posts = pgTable(
  'posts',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    content: text('content').notNull().default(''),
    excerpt: text('excerpt'),
    thumbnail: varchar('thumbnail', { length: 500 }),
    videoLink: text('video_link'),
    redirectUrl: varchar('redirect_url', { length: 500 }),
    status: postStatusEnum('status').notNull().default('draft'),
    type: postTypeEnum('type').notNull().default('post'),
    ctaMode: ctaModeEnum('cta_mode').notNull().default('auto'),
    ctaOverride: jsonb('cta_override').$type<CtaConfig | null>(),
    viewCount: integer('view_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_posts_status_type_created').on(table.status, table.type, table.createdAt),
    index('idx_posts_view_count').on(table.viewCount),
  ],
);

export const terms = pgTable(
  'terms',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    parentId: integer('parent_id').references((): AnyPgColumn => terms.id, {
      onDelete: 'set null',
    }),
    ctaConfig: jsonb('cta_config').$type<CtaConfig | null>(),
  },
  (table) => [index('idx_terms_parent_id').on(table.parentId)],
);

export const postTerms = pgTable(
  'post_terms',
  {
    postId: integer('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    termId: integer('term_id')
      .notNull()
      .references(() => terms.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.postId, table.termId] }),
    index('idx_post_terms_term_id').on(table.termId),
  ],
);

export const comments = pgTable(
  'comments',
  {
    id: serial('id').primaryKey(),
    postId: integer('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    parentId: integer('parent_id').references((): AnyPgColumn => comments.id, {
      onDelete: 'cascade',
    }),
    authorName: varchar('author_name', { length: 255 }).notNull(),
    authorEmail: varchar('author_email', { length: 255 }),
    authorIp: varchar('author_ip', { length: 64 }),
    content: text('content').notNull(),
    status: commentStatusEnum('status').notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_comments_post_status').on(table.postId, table.status),
    index('idx_comments_parent_id').on(table.parentId),
    index('idx_comments_created_at').on(table.createdAt),
  ],
);

export const postViews = pgTable(
  'post_views',
  {
    postId: integer('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    viewDate: date('view_date', { mode: 'string' }).notNull(),
    viewCount: integer('view_count').notNull().default(0),
    engagedReads: integer('engaged_reads').notNull().default(0),
    totalEngagedSeconds: integer('total_engaged_seconds').notNull().default(0),
    googleViews: integer('google_views').notNull().default(0),
    socialViews: integer('social_views').notNull().default(0),
    directViews: integer('direct_views').notNull().default(0),
    mobileViews: integer('mobile_views').notNull().default(0),
    desktopViews: integer('desktop_views').notNull().default(0),
    article50Reads: integer('article_50_reads').notNull().default(0),
    inlineImpressions: integer('inline_impressions').notNull().default(0),
    bottomImpressions: integer('bottom_impressions').notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.postId, table.viewDate] }),
    index('idx_post_views_date').on(table.viewDate),
  ],
);

export const pageViews = pgTable(
  'page_views',
  {
    pageKey: pageKeyEnum('page_key').notNull(),
    viewDate: date('view_date', { mode: 'string' }).notNull(),
    viewCount: integer('view_count').notNull().default(0),
    googleViews: integer('google_views').notNull().default(0),
    socialViews: integer('social_views').notNull().default(0),
    directViews: integer('direct_views').notNull().default(0),
    mobileViews: integer('mobile_views').notNull().default(0),
    desktopViews: integer('desktop_views').notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.pageKey, table.viewDate] }),
    index('idx_page_views_date').on(table.viewDate),
  ],
);

export const ctaEvents = pgTable(
  'cta_events',
  {
    id: serial('id').primaryKey(),
    eventDate: date('event_date', { mode: 'string' }).notNull(),
    channel: ctaChannelEnum('channel').notNull(),
    placement: ctaPlacementEnum('placement').notNull(),
    pageKey: varchar('page_key', { length: 32 }).notNull(),
    postId: integer('post_id').references(() => posts.id, { onDelete: 'set null' }),
    attributedPostId: integer('attributed_post_id').references(() => posts.id, {
      onDelete: 'set null',
    }),
    sourceChannel: analyticsSourceEnum('source_channel').notNull().default('direct'),
    deviceType: analyticsDeviceEnum('device_type').notNull().default('desktop'),
    sessionId: varchar('session_id', { length: 32 }),
    ctaVariant: ctaVariantEnum('cta_variant'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_cta_events_date').on(table.eventDate),
    index('idx_cta_events_date_placement').on(table.eventDate, table.placement),
    index('idx_cta_events_date_session').on(table.eventDate, table.sessionId),
    index('idx_cta_events_post').on(table.postId),
    index('idx_cta_events_attributed').on(table.attributedPostId),
  ],
);

export const ctaIntents = pgTable(
  'cta_intents',
  {
    id: serial('id').primaryKey(),
    eventDate: date('event_date', { mode: 'string' }).notNull(),
    action: ctaIntentActionEnum('action').notNull(),
    placement: ctaPlacementEnum('placement').notNull(),
    pageKey: varchar('page_key', { length: 32 }).notNull(),
    postId: integer('post_id').references(() => posts.id, { onDelete: 'set null' }),
    attributedPostId: integer('attributed_post_id').references(() => posts.id, {
      onDelete: 'set null',
    }),
    sourceChannel: analyticsSourceEnum('source_channel').notNull().default('direct'),
    deviceType: analyticsDeviceEnum('device_type').notNull().default('desktop'),
    sessionId: varchar('session_id', { length: 32 }),
    ctaVariant: ctaVariantEnum('cta_variant'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_cta_intents_date').on(table.eventDate),
    index('idx_cta_intents_date_placement').on(table.eventDate, table.placement),
    index('idx_cta_intents_date_session').on(table.eventDate, table.sessionId),
    index('idx_cta_intents_post').on(table.postId),
    index('idx_cta_intents_attributed').on(table.attributedPostId),
  ],
);

export const searchQueries = pgTable(
  'search_queries',
  {
    query: varchar('query', { length: 120 }).notNull(),
    searchDate: date('search_date', { mode: 'string' }).notNull(),
    searchCount: integer('search_count').notNull().default(1),
    lastResultCount: integer('last_result_count').notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.query, table.searchDate] }),
    index('idx_search_queries_date').on(table.searchDate),
    index('idx_search_queries_date_results').on(table.searchDate, table.lastResultCount),
  ],
);

export const contactInquiries = pgTable(
  'contact_inquiries',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 32 }).notNull(),
    subject: varchar('subject', { length: 120 }).notNull().default('other'),
    message: text('message').notNull().default(''),
    ipAddress: varchar('ip_address', { length: 64 }),
    sourcePostId: integer('source_post_id').references(() => posts.id, { onDelete: 'set null' }),
    sourceChannel: analyticsSourceEnum('source_channel'),
    placement: ctaPlacementEnum('placement'),
    sessionId: varchar('session_id', { length: 32 }),
    status: inquiryStatusEnum('status').notNull().default('new'),
    leadQuality: leadQualityEnum('lead_quality').notNull().default('unrated'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_inquiries_status_created').on(table.status, table.createdAt),
    index('idx_inquiries_quality_created').on(table.leadQuality, table.createdAt),
    index('idx_inquiries_source_post').on(table.sourcePostId),
    index('idx_inquiries_phone').on(table.phone),
    index('idx_inquiries_created').on(table.createdAt),
  ],
);
