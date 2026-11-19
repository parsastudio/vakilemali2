export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  await purgeAllIsrCache();
  return {
    success: true,
    message: 'تمامی کش‌های صفحات و داده‌های ISR با موفقیت پاک‌سازی شدند.',
  };
});
