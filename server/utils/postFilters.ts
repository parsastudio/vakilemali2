import { and, eq, isNull, or, type SQL } from 'drizzle-orm';
import { posts } from '../db/schema';

export function publishedMainPostWhere(): SQL {
  return and(
    eq(posts.status, 'published'),
    eq(posts.type, 'post'),
    or(isNull(posts.redirectUrl), eq(posts.redirectUrl, '')),
  )!;
}

export function publishedPublicWhere(): SQL {
  return and(
    eq(posts.status, 'published'),
    or(isNull(posts.redirectUrl), eq(posts.redirectUrl, '')),
  )!;
}
