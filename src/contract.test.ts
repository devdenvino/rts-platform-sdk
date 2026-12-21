import { expect, it } from 'vitest'
import { CONTRACT_VERSION, type Mount } from './index'

it('exposes the contract version the hub checks', () => {
  expect(CONTRACT_VERSION).toBe(2)
})

it('accepts a minimal mount function', () => {
  const mount: Mount = () => () => {}
  expect(typeof mount({} as HTMLElement, {} as never)).toBe('function')
})
