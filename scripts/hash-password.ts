import { hashPassword } from '../server/utils/password';

async function main(): Promise<void> {
  const input = process.argv[2];
  if (!input) {
    console.error('Usage: pnpm auth:hash "<your-strong-password>"');
    process.exitCode = 1;
    return;
  }

  const hash = await hashPassword(input);
  console.log('\nGenerated NUXT_ADMIN_PASSWORD_HASH:\n');
  console.log(hash);
  console.log('');
}

main().catch((error) => {
  console.error('Failed to hash password:', error);
  process.exitCode = 1;
});
