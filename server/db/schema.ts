import { relations } from 'drizzle-orm';
import {
  type AnyPgColumn,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const postStatusEnum = pgEnum('post_status', ['published', 'draft', 'archived']);
export const postTypeEnum = pgEnum('post_type', ['post', 'page']);
export const commentStatusEnum = pgEnum('comment_status', ['pending', 'approved', 'spam']);
export const inquiryStatusEnum = pgEnum('inquiry_status', ['new', 'reviewed', 'archived']);
export const pageKeyEnum = pgEnum('page_key', ['home', 'articles', 'about-us', 'contact']);
export const analyticsSourceEnum = pgEnum('analytics_source', [
  'google',
  'social',
  'referral',
  'direct',
]);
export const analyticsDeviceEnum = pgEnum('analytics_device', ['mobile', 'desktop']);
export const ctaChannelEnum = pgEnum('cta_channel', [
  'phone',
  'eitaa',
  'whatsapp',
  'contact_form',
]);
export const ctaPlacementEnum = pgEnum('cta_placement', [
  'header',
  'footer',
  'mobile_drawer',
  'article_cta',
  'floating_cta',
  'home_hero',
  'home_bottom',
  'about_hero',
  'about_cta',
  'contact_page',
]);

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
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_cta_events_date').on(table.eventDate),
    index('idx_cta_events_post').on(table.postId),
    index('idx_cta_events_attributed').on(table.attributedPostId),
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
    status: inquiryStatusEnum('status').notNull().default('new'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_inquiries_status_created').on(table.status, table.createdAt)],
);

export const postsRelations = relations(posts, ({ many }) => ({
  postTerms: many(postTerms),
  comments: many(comments),
  views: many(postViews),
  ctaEvents: many(ctaEvents, { relationName: 'ctaDirectPost' }),
  attributedCtaEvents: many(ctaEvents, { relationName: 'ctaAttributedPost' }),
  inquiries: many(contactInquiries),
}));

export const ctaEventsRelations = relations(ctaEvents, ({ one }) => ({
  post: one(posts, {
    fields: [ctaEvents.postId],
    references: [posts.id],
    relationName: 'ctaDirectPost',
  }),
  attributedPost: one(posts, {
    fields: [ctaEvents.attributedPostId],
    references: [posts.id],
    relationName: 'ctaAttributedPost',
  }),
}));

export const contactInquiriesRelations = relations(contactInquiries, ({ one }) => ({
  sourcePost: one(posts, {
    fields: [contactInquiries.sourcePostId],
    references: [posts.id],
  }),
}));

export const termsRelations = relations(terms, ({ one, many }) => ({
  parent: one(terms, {
    fields: [terms.parentId],
    references: [terms.id],
    relationName: 'termHierarchy',
  }),
  children: many(terms, { relationName: 'termHierarchy' }),
  postTerms: many(postTerms),
}));

export const postTermsRelations = relations(postTerms, ({ one }) => ({
  post: one(posts, {
    fields: [postTerms.postId],
    references: [posts.id],
  }),
  term: one(terms, {
    fields: [postTerms.termId],
    references: [terms.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  post: one(posts, {
    fields: [comments.postId],
    references: [posts.id],
  }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
    relationName: 'commentHierarchy',
  }),
  replies: many(comments, { relationName: 'commentHierarchy' }),
}));

export const postViewsRelations = relations(postViews, ({ one }) => ({
  post: one(posts, {
    fields: [postViews.postId],
    references: [posts.id],
  }),
}));
