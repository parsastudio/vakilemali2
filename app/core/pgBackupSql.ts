import type { CleanMigrationDataset } from '~/domain/migration';
import { stripNullBytes } from '~/core/migrationHelpers';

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

const PG_SCHEMA_PREAMBLE = [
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
    ...PG_SCHEMA_PREAMBLE,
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
      ['id', 'post_id', 'parent_id', 'author_name', 'author_email', 'author_ip', 'content', 'status', 'created_at'],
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
  ];

  return lines.join('\n');
}
