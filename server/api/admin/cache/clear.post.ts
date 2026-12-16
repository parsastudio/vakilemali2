export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const storage = useStorage('isr');
  const keys = await storage.getKeys();
  if (keys.length > 0) {
    await Promise.all(keys.map((key) => storage.removeItem(key)));
  }

  return {
    success: true,
    clearedCount: keys.length,
    message: 'کش صفحات عمومی سایت با موفقیت پاکسازی شد.',
  };
});
