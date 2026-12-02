import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Без globals Testing Library не чистит DOM сама.
afterEach(() => cleanup())

// jsdom не умеет ResizeObserver — он нужен графикам Recharts.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver
