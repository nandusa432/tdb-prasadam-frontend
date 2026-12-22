import { ApiError } from './types.ts'
import type { MockApiConfig } from './types.ts'

const DEFAULT_CONFIG: MockApiConfig = {
  minDelayMs: 200,
  maxDelayMs: 1000,
  failRate: 0.1,
}

let currentConfig: MockApiConfig = { ...DEFAULT_CONFIG }

export function configureMockApi(partial: Partial<MockApiConfig>): void {
  currentConfig = {
    ...currentConfig,
    ...partial,
  }
}

export function resetMockApiConfig(): void {
  currentConfig = { ...DEFAULT_CONFIG }
}

export function getMockApiConfig(): MockApiConfig {
  return { ...currentConfig }
}

/**
 * Reads `?failRate=` from the browser URL if present and valid (0..1),
 * allowing manual or E2E testing with `?failRate=1` to force failures.
 */
export function getEffectiveFailRate(): number {
  if (typeof window !== 'undefined' && window.location?.search) {
    const params = new URLSearchParams(window.location.search)
    const raw = params.get('failRate')
    if (raw !== null && raw.trim() !== '') {
      const parsed = Number(raw)
      if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
        return parsed
      }
    }
  }
  return currentConfig.failRate
}

function getRandomDelayMs(): number {
  const min = Math.max(0, currentConfig.minDelayMs)
  const max = Math.max(min, currentConfig.maxDelayMs)
  if (min === max) {
    return min
  }
  return Math.floor(min + Math.random() * (max - min + 1))
}

export async function simulateNetwork(): Promise<void> {
  const delayMs = getRandomDelayMs()
  if (delayMs > 0) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, delayMs)
    })
  }

  const failRate = getEffectiveFailRate()
  if (Math.random() < failRate) {
    throw new ApiError(
      'NETWORK_ERROR',
      'Unable to reach the temple booking counter. Please try again.',
    )
  }
}
