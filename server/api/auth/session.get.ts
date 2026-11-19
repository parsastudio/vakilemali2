import { getAdminSession } from '../../utils/auth';

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-cache, no-store, must-revalidate');
  return getAdminSession(event);
});
