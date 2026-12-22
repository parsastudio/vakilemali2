-- Idempotent PostgreSQL performance & search indexes.
-- Run manually on production/staging database after backup:
--   psql "$NUXT_DATABASE_URL" -f server/db/sql/001_performance_indexes.sql

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Supporting B-tree indexes
CREATE INDEX IF NOT EXISTS idx_inquiries_source_post ON contact_inquiries (source_post_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_phone ON contact_inquiries (phone);
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments (parent_id);

-- Trigram GIN indexes to accelerate ILIKE '%...%' search queries
CREATE INDEX IF NOT EXISTS idx_posts_title_trgm ON posts USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_posts_content_trgm ON posts USING gin (content gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_comments_author_name_trgm ON comments USING gin (author_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_comments_content_trgm ON comments USING gin (content gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_inquiries_name_trgm ON contact_inquiries USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_inquiries_phone_trgm ON contact_inquiries USING gin (phone gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_inquiries_message_trgm ON contact_inquiries USING gin (message gin_trgm_ops);
