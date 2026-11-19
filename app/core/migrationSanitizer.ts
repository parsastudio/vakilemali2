import {
  CleanPgCommentSchema,
  CleanPgPostSchema,
  CleanPgPostTermSchema,
  CleanPgPostViewSchema,
  CleanPgTermSchema,
  type CleanMigrationDataset,
  type CleanPgComment,
  type CleanPgPost,
  type CleanPgPostTerm,
  type CleanPgPostView,
  type CleanPgTerm,
  type RawMysqlComment,
  type RawMysqlPost,
  type RawMysqlPostTerm,
  type RawMysqlPostView,
  type RawMysqlTerm,
} from '~/domain/migration';
import { getTehranDateKey } from '~/core/date';
import { normalizeSlug, normalizeText } from '~/core/normalize';

function stripNullBytes(value: string): string {
  return value.replace(/\0/g, '');
}

function normalizeOptionalString(value: string | null | undefined, maxLength?: number): string | null {
  if (!value) return null;
  const cleaned = stripNullBytes(value).trim();
  if (!cleaned) return null;
  return maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

function parseMysqlTimestampToIso(value: Date | string | null | undefined, fallbackIso: string): string {
  if (!value) return fallbackIso;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? fallbackIso : value.toISOString();
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('0000-00-00')) {
    return fallbackIso;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? fallbackIso : parsed.toISOString();
}

function parseMysqlDateOnly(value: Date | string): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : getTehranDateKey(value);
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('0000-00-00')) {
    return null;
  }
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (match && match[1]) {
    return match[1];
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : getTehranDateKey(parsed);
}

export function normalizeThumbnailPath(rawPath: string | null | undefined): string | null {
  const cleaned = normalizeOptionalString(rawPath);
  if (!cleaned) return null;

  let pathOnly = cleaned;
  if (/^https?:\/\//i.test(cleaned)) {
    try {
      const url = new URL(cleaned);
      pathOnly = url.pathname;
    } catch {
      pathOnly = cleaned;
    }
  }

  pathOnly = pathOnly.replace(/^\/?wp-content\/uploads\//i, '/uploads/');
  if (!pathOnly.startsWith('/')) {
    pathOnly = pathOnly.startsWith('uploads/') ? `/${pathOnly}` : `/uploads/${pathOnly}`;
  }
  return pathOnly.slice(0, 500);
}

function mapLegacyPostStatus(rawStatus: string | null | undefined): 'published' | 'draft' | 'archived' {
  const status = (rawStatus ?? '').trim().toLowerCase();
  if (status === 'published' || status === 'publish') return 'published';
  if (status === 'archived') return 'archived';
  return 'draft';
}

function mapLegacyPostType(rawType: string | null | undefined): 'post' | 'page' {
  const postType = (rawType ?? '').trim().toLowerCase();
  return postType === 'page' ? 'page' : 'post';
}

function mapLegacyApprovedFlag(rawApproved: boolean | number | string | null | undefined): boolean {
  if (typeof rawApproved === 'boolean') return rawApproved;
  if (typeof rawApproved === 'number') return rawApproved === 1;
  if (typeof rawApproved === 'string') {
    const normalized = rawApproved.trim().toLowerCase();
    return normalized === '1' || normalized === 'true';
  }
  return false;
}

function mapLegacyCommentStatus(
  rawStatus: string | null | undefined,
  rawApproved: boolean | number | string | null | undefined,
): 'pending' | 'approved' | 'spam' {
  const status = (rawStatus ?? '').trim().toLowerCase();
  if (status === 'approved' || status === '1') return 'approved';
  if (status === 'spam') return 'spam';
  if (status === 'pending' || status === '0') return 'pending';
  return mapLegacyApprovedFlag(rawApproved) ? 'approved' : 'pending';
}

function ensureUniqueSlug(candidate: string, id: number, usedSlugs: Set<string>, maxLen = 255): string {
  const base = candidate.slice(0, maxLen) || `item-${id}`;
  if (!usedSlugs.has(base)) {
    usedSlugs.add(base);
    return base;
  }
  const suffix = `-${id}`;
  const deduped = `${base.slice(0, maxLen - suffix.length)}${suffix}`;
  usedSlugs.add(deduped);
  return deduped;
}

export function sanitizeLegacyPosts(rows: RawMysqlPost[], nowIso = new Date().toISOString()): CleanPgPost[] {
  const usedSlugs = new Set<string>();
  const result: CleanPgPost[] = [];

  for (const row of rows) {
    const title = stripNullBytes(normalizeText(row.title ?? '')) || `مطلب شماره ${row.id}`;
    const rawSlug = stripNullBytes((row.slug ?? '').trim());
    let decodedSlug = rawSlug;
    try {
      decodedSlug = decodeURIComponent(rawSlug);
    } catch {
      decodedSlug = rawSlug;
    }

    const baseSlug = decodedSlug || normalizeSlug(title, 200) || `post-${row.id}`;
    const slug = ensureUniqueSlug(baseSlug, row.id, usedSlugs, 255);
    const createdAt = parseMysqlTimestampToIso(row.created_at, nowIso);
    const updatedAt = parseMysqlTimestampToIso(row.updated_at, createdAt);

    const parsed = CleanPgPostSchema.parse({
      id: row.id,
      title,
      slug,
      content: stripNullBytes(row.content ?? ''),
      excerpt: normalizeOptionalString(row.excerpt),
      thumbnail: normalizeThumbnailPath(row.thumbnail),
      videoLink: normalizeOptionalString(row.video_link),
      redirectUrl: normalizeOptionalString(row.redirect_url, 500),
      status: mapLegacyPostStatus(row.status),
      type: mapLegacyPostType(row.type),
      approved: mapLegacyApprovedFlag(row.approved),
      viewCount: Math.max(0, Number(row.view_count ?? 0)),
      createdAt,
      updatedAt,
    });

    result.push(parsed);
  }

  return result;
}

function topologicalSortByParent<T extends { id: number; parentId: number | null }>(items: T[]): T[] {
  const byId = new Map<number, T>();
  for (const item of items) {
    byId.set(item.id, item);
  }

  const sanitized = items.map((item) => {
    const validParent =
      item.parentId !== null && item.parentId !== item.id && byId.has(item.parentId)
        ? item.parentId
        : null;
    return { ...item, parentId: validParent };
  });

  const resolvedMap = new Map<number, T>();
  for (const item of sanitized) {
    resolvedMap.set(item.id, item);
  }

  const visited = new Map<number, 'visiting' | 'done'>();
  const ordered: T[] = [];

  function visit(node: T): void {
    const state = visited.get(node.id);
    if (state === 'done') return;

    if (state === 'visiting') {
      node.parentId = null;
      return;
    }

    visited.set(node.id, 'visiting');

    if (node.parentId !== null) {
      const parent = resolvedMap.get(node.parentId);
      if (parent) {
        if (visited.get(parent.id) === 'visiting') {
          node.parentId = null;
        } else {
          visit(parent);
        }
      } else {
        node.parentId = null;
      }
    }

    visited.set(node.id, 'done');
    ordered.push(node);
  }

  for (const item of sanitized) {
    visit(item);
  }

  return ordered;
}

export function sanitizeLegacyTerms(rows: RawMysqlTerm[]): CleanPgTerm[] {
  const usedSlugs = new Set<string>();
  const cleaned: CleanPgTerm[] = [];

  for (const row of rows) {
    const name = stripNullBytes(normalizeText(row.name ?? '')).slice(0, 255) || `دسته ${row.id}`;
    const rawSlug = stripNullBytes((row.slug ?? '').trim());
    let decodedSlug = rawSlug;
    try {
      decodedSlug = decodeURIComponent(rawSlug);
    } catch {
      decodedSlug = rawSlug;
    }
    const baseSlug = decodedSlug || normalizeSlug(name, 200) || `term-${row.id}`;
    const slug = ensureUniqueSlug(baseSlug, row.id, usedSlugs, 255);
    const rawParentId = row.parent_id && row.parent_id > 0 ? row.parent_id : null;

    cleaned.push(
      CleanPgTermSchema.parse({
        id: row.id,
        name,
        slug,
        parentId: rawParentId,
      }),
    );
  }

  return topologicalSortByParent(cleaned);
}

export function sanitizeLegacyPostTerms(
  rows: RawMysqlPostTerm[],
  validPostIds: Set<number>,
  validTermIds: Set<number>,
): CleanPgPostTerm[] {
  const seen = new Set<string>();
  const result: CleanPgPostTerm[] = [];

  for (const row of rows) {
    if (!validPostIds.has(row.post_id) || !validTermIds.has(row.term_id)) {
      continue;
    }
    const key = `${row.post_id}:${row.term_id}`;
    if (seen.has(key)) continue;
    seen.add(key);

    result.push(
      CleanPgPostTermSchema.parse({
        postId: row.post_id,
        termId: row.term_id,
      }),
    );
  }

  return result;
}

export function sanitizeLegacyComments(
  rows: RawMysqlComment[],
  validPostIds: Set<number>,
  nowIso = new Date().toISOString(),
): CleanPgComment[] {
  const cleaned: CleanPgComment[] = [];

  for (const row of rows) {
    if (!validPostIds.has(row.post_id)) continue;

    const content = stripNullBytes(row.content ?? '').trim();
    if (!content) continue;

    const authorName =
      stripNullBytes(normalizeText(row.author_name ?? '')).slice(0, 255) || 'کاربر مهمان';
    const rawParentId = row.parent_id && row.parent_id > 0 ? row.parent_id : null;

    cleaned.push(
      CleanPgCommentSchema.parse({
        id: row.id,
        postId: row.post_id,
        parentId: rawParentId,
        authorName,
        authorEmail: normalizeOptionalString(row.author_email, 255),
        authorIp: normalizeOptionalString(row.author_ip, 64),
        content,
        status: mapLegacyCommentStatus(row.status, row.approved),
        createdAt: parseMysqlTimestampToIso(row.created_at, nowIso),
      }),
    );
  }

  return topologicalSortByParent(cleaned);
}

export function sanitizeLegacyPostViews(
  rows: RawMysqlPostView[],
  validPostIds: Set<number>,
): CleanPgPostView[] {
  const aggregated = new Map<string, CleanPgPostView>();

  for (const row of rows) {
    if (!validPostIds.has(row.post_id)) continue;
    const viewDate = parseMysqlDateOnly(row.view_date);
    if (!viewDate) continue;

    const key = `${row.post_id}:${viewDate}`;
    const existing = aggregated.get(key);
    const count = Math.max(0, Number(row.view_count ?? 0));

    if (existing) {
      existing.viewCount += count;
    } else {
      aggregated.set(
        key,
        CleanPgPostViewSchema.parse({
          postId: row.post_id,
          viewDate,
          viewCount: count,
        }),
      );
    }
  }

  return Array.from(aggregated.values());
}

export function escapePgLiteral(value: string | number | boolean | null): string {
  if (value === null) return 'NULL';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '0';
  }
  const clean = stripNullBytes(value).replace(/'/g, "''");
  return `'${clean}'`;
}

function buildBatchInserts(
  table: string,
  columns: string[],
  rows: Array<Array<string | number | boolean | null>>,
  batchSize = 200,
): string[] {
  if (rows.length === 0) return [];

  const statements: string[] = [];
  const columnList = columns.join(', ');

  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const valuesBlock = chunk
      .map((row) => `  (${row.map((cell) => escapePgLiteral(cell)).join(', ')})`)
      .join(',\n');
    statements.push(`INSERT INTO ${table} (${columnList}) VALUES\n${valuesBlock};`);
  }

  return statements;
}

export function generatePostgresBackupSql(
  dataset: CleanMigrationDataset,
  generatedAtIso = new Date().toISOString(),
): string {
  const lines: string[] = [
    '-- ============================================================================',
    '-- Vakilemali PostgreSQL Full Schema & Data Backup',
    `-- Generated At (UTC): ${generatedAtIso}`,
    `-- Stats: posts=${dataset.posts.length}, terms=${dataset.terms.length}, post_terms=${dataset.postTerms.length}, comments=${dataset.comments.length}, post_views=${dataset.postViews.length}`,
    '-- ============================================================================',
    '',
    'BEGIN;',
    'SET statement_timeout = 0;',
    "SET client_encoding = 'UTF8';",
    'SET standard_conforming_strings = on;',
    '',
    'DO $$ BEGIN',
    "  CREATE TYPE post_status AS ENUM ('published', 'draft', 'archived');",
    'EXCEPTION WHEN duplicate_object THEN NULL;',
    'END $$;',
    '',
    'DO $$ BEGIN',
    "  CREATE TYPE post_type AS ENUM ('post', 'page');",
    'EXCEPTION WHEN duplicate_object THEN NULL;',
    'END $$;',
    '',
    'DO $$ BEGIN',
    "  CREATE TYPE comment_status AS ENUM ('pending', 'approved', 'spam');",
    'EXCEPTION WHEN duplicate_object THEN NULL;',
    'END $$;',
    '',
    'DO $$ BEGIN',
    "  CREATE TYPE inquiry_status AS ENUM ('new', 'reviewed', 'archived');",
    'EXCEPTION WHEN duplicate_object THEN NULL;',
    'END $$;',
    '',
    'CREATE TABLE IF NOT EXISTS posts (',
    '  id SERIAL PRIMARY KEY,',
    '  title TEXT NOT NULL,',
    '  slug VARCHAR(255) NOT NULL UNIQUE,',
    "  content TEXT NOT NULL DEFAULT '',",
    '  excerpt TEXT,',
    '  thumbnail VARCHAR(500),',
    '  video_link TEXT,',
    '  redirect_url VARCHAR(500),',
    "  status post_status NOT NULL DEFAULT 'draft',",
    "  type post_type NOT NULL DEFAULT 'post',",
    '  approved BOOLEAN NOT NULL DEFAULT FALSE,',
    '  view_count INTEGER NOT NULL DEFAULT 0,',
    '  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),',
    '  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()',
    ');',
    'CREATE INDEX IF NOT EXISTS idx_posts_status_type_created ON posts (status, type, created_at);',
    'CREATE INDEX IF NOT EXISTS idx_posts_view_count ON posts (view_count);',
    '',
    'CREATE TABLE IF NOT EXISTS terms (',
    '  id SERIAL PRIMARY KEY,',
    '  name VARCHAR(255) NOT NULL,',
    '  slug VARCHAR(255) NOT NULL UNIQUE,',
    '  parent_id INTEGER REFERENCES terms(id) ON DELETE SET NULL',
    ');',
    'CREATE INDEX IF NOT EXISTS idx_terms_parent_id ON terms (parent_id);',
    '',
    'CREATE TABLE IF NOT EXISTS post_terms (',
    '  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,',
    '  term_id INTEGER NOT NULL REFERENCES terms(id) ON DELETE CASCADE,',
    '  PRIMARY KEY (post_id, term_id)',
    ');',
    'CREATE INDEX IF NOT EXISTS idx_post_terms_term_id ON post_terms (term_id);',
    '',
    'CREATE TABLE IF NOT EXISTS comments (',
    '  id SERIAL PRIMARY KEY,',
    '  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,',
    '  parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,',
    '  author_name VARCHAR(255) NOT NULL,',
    '  author_email VARCHAR(255),',
    '  author_ip VARCHAR(64),',
    '  content TEXT NOT NULL,',
    "  status comment_status NOT NULL DEFAULT 'pending',",
    '  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()',
    ');',
    'CREATE INDEX IF NOT EXISTS idx_comments_post_status ON comments (post_id, status);',
    'CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments (created_at);',
    '',
    'CREATE TABLE IF NOT EXISTS post_views (',
    '  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,',
    '  view_date DATE NOT NULL,',
    '  view_count INTEGER NOT NULL DEFAULT 0,',
    '  PRIMARY KEY (post_id, view_date)',
    ');',
    'CREATE INDEX IF NOT EXISTS idx_post_views_date ON post_views (view_date);',
    '',
    'CREATE TABLE IF NOT EXISTS contact_inquiries (',
    '  id SERIAL PRIMARY KEY,',
    '  name VARCHAR(255) NOT NULL,',
    '  phone VARCHAR(32) NOT NULL,',
    "  subject VARCHAR(120) NOT NULL DEFAULT 'other',",
    "  message TEXT NOT NULL DEFAULT '',",
    '  ip_address VARCHAR(64),',
    "  status inquiry_status NOT NULL DEFAULT 'new',",
    '  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()',
    ');',
    'CREATE INDEX IF NOT EXISTS idx_inquiries_status_created ON contact_inquiries (status, created_at);',
    '',
    'TRUNCATE TABLE contact_inquiries, post_views, comments, post_terms, terms, posts RESTART IDENTITY CASCADE;',
    '',
  ];

  lines.push(
    ...buildBatchInserts(
      'posts',
      [
        'id',
        'title',
        'slug',
        'content',
        'excerpt',
        'thumbnail',
        'video_link',
        'redirect_url',
        'status',
        'type',
        'approved',
        'view_count',
        'created_at',
        'updated_at',
      ],
      dataset.posts.map((p) => [
        p.id,
        p.title,
        p.slug,
        p.content,
        p.excerpt,
        p.thumbnail,
        p.videoLink,
        p.redirectUrl,
        p.status,
        p.type,
        p.approved,
        p.viewCount,
        p.createdAt,
        p.updatedAt,
      ]),
    ),
    '',
    ...buildBatchInserts(
      'terms',
      ['id', 'name', 'slug', 'parent_id'],
      dataset.terms.map((t) => [t.id, t.name, t.slug, t.parentId]),
    ),
    '',
    ...buildBatchInserts(
      'post_terms',
      ['post_id', 'term_id'],
      dataset.postTerms.map((pt) => [pt.postId, pt.termId]),
      500,
    ),
    '',
    ...buildBatchInserts(
      'comments',
      [
        'id',
        'post_id',
        'parent_id',
        'author_name',
        'author_email',
        'author_ip',
        'content',
        'status',
        'created_at',
      ],
      dataset.comments.map((c) => [
        c.id,
        c.postId,
        c.parentId,
        c.authorName,
        c.authorEmail,
        c.authorIp,
        c.content,
        c.status,
        c.createdAt,
      ]),
    ),
    '',
    ...buildBatchInserts(
      'post_views',
      ['post_id', 'view_date', 'view_count'],
      dataset.postViews.map((pv) => [pv.postId, pv.viewDate, pv.viewCount]),
      500,
    ),
    '',
    "SELECT setval(pg_get_serial_sequence('posts', 'id'), COALESCE((SELECT MAX(id) FROM posts), 1), (SELECT COUNT(*) > 0 FROM posts));",
    "SELECT setval(pg_get_serial_sequence('terms', 'id'), COALESCE((SELECT MAX(id) FROM terms), 1), (SELECT COUNT(*) > 0 FROM terms));",
    "SELECT setval(pg_get_serial_sequence('comments', 'id'), COALESCE((SELECT MAX(id) FROM comments), 1), (SELECT COUNT(*) > 0 FROM comments));",
    "SELECT setval(pg_get_serial_sequence('contact_inquiries', 'id'), COALESCE((SELECT MAX(id) FROM contact_inquiries), 1), (SELECT COUNT(*) > 0 FROM contact_inquiries));",
    '',
    'COMMIT;',
    '',
  );

  return lines.join('\n');
}
