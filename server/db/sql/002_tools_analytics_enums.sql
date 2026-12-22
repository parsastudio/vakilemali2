-- Idempotent PostgreSQL enum additions for legal tools analytics.
-- Run manually on production/staging database BEFORE deploying this release:
--   psql "$NUXT_DATABASE_URL" -f server/db/sql/002_tools_analytics_enums.sql

ALTER TYPE page_key ADD VALUE IF NOT EXISTS 'tools';
ALTER TYPE cta_placement ADD VALUE IF NOT EXISTS 'tool_page';
