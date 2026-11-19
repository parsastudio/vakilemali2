// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs';

export default withNuxt(
  {
    ignores: ['backups/**', 'storage/**', '.nuxt/**', '.output/**', 'dist/**'],
  },
  {
    rules: {
      'vue/no-v-html': 'off',
    },
  },
);
