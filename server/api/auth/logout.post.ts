import { clearAdminAuthCookie } from '../../utils/auth';
import { toSessionDto } from '../../utils/dto';

export default defineEventHandler((event) => {
  clearAdminAuthCookie(event);
  return toSessionDto(false);
});
