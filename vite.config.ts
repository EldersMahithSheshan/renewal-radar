import { defineConfig } from 'vitest/config';
import { securityHeaders } from './scripts/security-headers.mjs';

export default defineConfig({
  base: './',
  preview: { headers: securityHeaders },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
