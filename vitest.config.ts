import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      exclude: ['**/*.test.ts', '**/index.ts'],
      include: ['src/**/*.ts'],
      thresholds: {
        branches: 85,
        functions: 85,
        lines: 85,
        perFile: true,
        statements: 85,
      },
    },
    environment: 'node',
  },
})
