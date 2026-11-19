export default defineEventHandler((event) => {
  clearAdminAuthCookie(event);
  return toSessionDto(false);
});
