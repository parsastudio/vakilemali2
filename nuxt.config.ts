import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  alias: {
    '~': fileURLToPath(new URL('./app', import.meta.url)),
    '@': fileURLToPath(new URL('./app', import.meta.url)),
    '#server': fileURLToPath(new URL('./server', import.meta.url)),
  },

  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxt/eslint'],

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  typescript: {
    strict: true,
    typeCheck: 'build',
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'fa',
        dir: 'rtl',
      },
      link: [
        {
          rel: 'icon',
          type: 'image/svg+xml',
          href: '/logo.svg',
        },
        {
          rel: 'preload',
          as: 'font',
          type: 'font/woff2',
          href: '/Vazirmatn.woff2',
          crossorigin: 'anonymous',
        },
      ],
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#faf9f6' },
        { name: 'color-scheme', content: 'light' },
      ],
    },
  },

  runtimeConfig: {
    databaseUrl: '',
    adminPasswordHash: '',
    adminAuthSecret: '',
    uploadsDir: './storage/uploads',
    public: {
      siteUrl: 'https://vakilemali.com',
      siteName: 'وکیل مالی',
      lawyerName: 'مرضیه توانگر',
      lawyerPhone: '09002450090',
      eitaaId: 'vakilemali',
    },
  },

  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    },
    '/logo.svg': {
      headers: { 'Cache-Control': 'public, max-age=2592000' },
    },
    '/lawyer-full.jpg': {
      headers: { 'Cache-Control': 'public, max-age=2592000' },
    },
    '/lawyer-avatar.webp': {
      headers: { 'Cache-Control': 'public, max-age=2592000' },
    },
  },

  nitro: {
    storage: {
      cache: {
        driver: 'memory',
      },
      isr: {
        driver: 'fs',
        base: './storage/isr-cache',
      },
    },
  },
});
