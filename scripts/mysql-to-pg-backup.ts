import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import mysql, { type RowDataPacket } from 'mysql2/promise';
import postgres from 'postgres';
import {
  CleanMigrationDatasetSchema,
  RawMysqlCommentSchema,
  RawMysqlPostSchema,
  RawMysqlPostTermSchema,
  RawMysqlPostViewSchema,
  RawMysqlTermSchema,
} from '~/domain/migration';
import {
  generatePostgresBackupSql,
  sanitizeLegacyComments,
  sanitizeLegacyPosts,
  sanitizeLegacyPostTerms,
  sanitizeLegacyPostViews,
  sanitizeLegacyTerms,
} from '~/core/migrationSanitizer';

function loadDotEnvIfPresent(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) return;

  const content = readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;

    const key = line.slice(0, eqIdx).trim();
    if (!key || process.env[key] !== undefined) continue;

    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

async function getTableColumns(conn: mysql.Connection, dbName: string, tableName: string): Promise<Set<string>> {
  const [rows] = await conn.query<RowDataPacket[]>(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
    [dbName, tableName],
  );
  return new Set(rows.map((r) => String(r.COLUMN_NAME).toLowerCase()));
}

function formatBackupFilename(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    '_',
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
  ].join('');
  return `vakilemali_pg_backup_${stamp}.sql`;
}

async function runMigrationBackup(): Promise<void> {
  loadDotEnvIfPresent();
  const shouldApply = process.argv.includes('--apply');

  const mysqlHost = process.env.SOURCE_MYSQL_HOST || 'localhost';
  const mysqlPort = Number(process.env.SOURCE_MYSQL_PORT || '3306');
  const mysqlUser = process.env.SOURCE_MYSQL_USER || 'root';
  const mysqlPassword = process.env.SOURCE_MYSQL_PASSWORD || '';
  const mysqlDatabase = process.env.SOURCE_MYSQL_DATABASE || 'vakilemali';

  console.log(`Connecting to source MySQL (${mysqlHost}:${mysqlPort}/${mysqlDatabase})...`);

  const mysqlConn = await mysql.createConnection({
    host: mysqlHost,
    port: mysqlPort,
    user: mysqlUser,
    password: mysqlPassword,
    database: mysqlDatabase,
    charset: 'utf8mb4',
  });

  try {
    const postCols = await getTableColumns(mysqlConn, mysqlDatabase, 'posts');
    const commentCols = await getTableColumns(mysqlConn, mysqlDatabase, 'comments');
    const termCols = await getTableColumns(mysqlConn, mysqlDatabase, 'terms');

    const viewCountCol = postCols.has('view_count') ? 'view_count' : postCols.has('views') ? 'views AS view_count' : '0 AS view_count';
    const postSelectCols = [
      'id',
      'title',
      'slug',
      'content',
      'excerpt',
      'thumbnail',
      postCols.has('video_link') ? 'video_link' : 'NULL AS video_link',
      postCols.has('redirect_url') ? 'redirect_url' : 'NULL AS redirect_url',
      postCols.has('status') ? 'status' : "'published' AS status",
      postCols.has('type') ? 'type' : "'post' AS type",
      postCols.has('approved') ? 'approved' : '0 AS approved',
      viewCountCol,
      'created_at',
      postCols.has('updated_at') ? 'updated_at' : 'created_at AS updated_at',
    ].join(', ');

    const [rawPostRows] = await mysqlConn.query<RowDataPacket[]>(`SELECT ${postSelectCols} FROM posts ORDER BY id ASC`);

    const termSelectCols = [
      'id',
      'name',
      'slug',
      termCols.has('parent_id') ? 'parent_id' : 'NULL AS parent_id',
    ].join(', ');
    const [rawTermRows] = await mysqlConn.query<RowDataPacket[]>(`SELECT ${termSelectCols} FROM terms ORDER BY id ASC`);

    const [rawPostTermRows] = await mysqlConn.query<RowDataPacket[]>('SELECT post_id, term_id FROM post_terms');

    const commentSelectCols = [
      'id',
      'post_id',
      commentCols.has('parent_id') ? 'parent_id' : 'NULL AS parent_id',
      'author_name',
      commentCols.has('author_email') ? 'author_email' : 'NULL AS author_email',
      commentCols.has('author_ip') ? 'author_ip' : 'NULL AS author_ip',
      'content',
      commentCols.has('status') ? 'status' : 'NULL AS status',
      commentCols.has('approved') ? 'approved' : 'NULL AS approved',
      'created_at',
    ].join(', ');
    const [rawCommentRows] = await mysqlConn.query<RowDataPacket[]>(`SELECT ${commentSelectCols} FROM comments ORDER BY id ASC`);

    const [postViewTableCheck] = await mysqlConn.query<RowDataPacket[]>(
      `SELECT TABLE_NAME
       FROM INFORMATION_SCHEMA.TABLES
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN ('post_view', 'post_views')
       LIMIT 1`,
      [mysqlDatabase],
    );
    const postViewTableName = postViewTableCheck[0]?.TABLE_NAME ? String(postViewTableCheck[0].TABLE_NAME) : null;
    const [rawPostViewRows] = postViewTableName
      ? await mysqlConn.query<RowDataPacket[]>(`SELECT post_id, view_date, view_count FROM ${postViewTableName}`)
      : [[]];

    const parsedPosts = rawPostRows.map((row) => RawMysqlPostSchema.parse(row));
    const parsedTerms = rawTermRows.map((row) => RawMysqlTermSchema.parse(row));
    const parsedPostTerms = rawPostTermRows.map((row) => RawMysqlPostTermSchema.parse(row));
    const parsedComments = rawCommentRows.map((row) => RawMysqlCommentSchema.parse(row));
    const parsedPostViews = rawPostViewRows.map((row) => RawMysqlPostViewSchema.parse(row));

    const cleanPosts = sanitizeLegacyPosts(parsedPosts);
    const validPostIds = new Set(cleanPosts.map((p) => p.id));

    const cleanTerms = sanitizeLegacyTerms(parsedTerms);
    const validTermIds = new Set(cleanTerms.map((t) => t.id));

    const cleanPostTerms = sanitizeLegacyPostTerms(parsedPostTerms, validPostIds, validTermIds);
    const cleanComments = sanitizeLegacyComments(parsedComments, validPostIds);
    const cleanPostViews = sanitizeLegacyPostViews(parsedPostViews, validPostIds);

    const dataset = CleanMigrationDatasetSchema.parse({
      posts: cleanPosts,
      terms: cleanTerms,
      postTerms: cleanPostTerms,
      comments: cleanComments,
      postViews: cleanPostViews,
    });

    const sqlDump = generatePostgresBackupSql(dataset);
    const backupsDir = path.resolve(process.cwd(), 'backups');
    await mkdir(backupsDir, { recursive: true });

    const filename = formatBackupFilename();
    const filePath = path.join(backupsDir, filename);
    await writeFile(filePath, sqlDump, 'utf8');

    console.log(`PostgreSQL backup file generated successfully: ${filePath}`);
    console.log(
      `Summary -> posts: ${dataset.posts.length}, terms: ${dataset.terms.length}, post_terms: ${dataset.postTerms.length}, comments: ${dataset.comments.length}, post_views: ${dataset.postViews.length}`,
    );

    if (shouldApply) {
      const fallbackUrl = process.env.POSTGRES_PASSWORD
        ? `postgresql://${encodeURIComponent(process.env.POSTGRES_USER || 'vakilemali')}:${encodeURIComponent(process.env.POSTGRES_PASSWORD)}@${process.env.POSTGRES_HOST || '127.0.0.1'}:${process.env.POSTGRES_PORT || '5432'}/${encodeURIComponent(process.env.POSTGRES_DB || 'vakilemali')}`
        : '';
      const pgUrl = process.env.NUXT_DATABASE_URL || process.env.DATABASE_URL || fallbackUrl;
      if (!pgUrl) {
        throw new Error('برای اجرای مستقیم (--apply)، مقدار NUXT_DATABASE_URL یا POSTGRES_PASSWORD باید تنظیم شده باشد.');
      }
      console.log('Applying generated SQL backup to target PostgreSQL database...');
      const pgClient = postgres(pgUrl, { max: 1 });
      try {
        await pgClient.unsafe(sqlDump);
        console.log('Target PostgreSQL database restored successfully.');
      } finally {
        await pgClient.end();
      }
    }
  } finally {
    await mysqlConn.end();
  }
}

runMigrationBackup().catch((error) => {
  console.error('Migration backup failed:', error);
  process.exitCode = 1;
});
