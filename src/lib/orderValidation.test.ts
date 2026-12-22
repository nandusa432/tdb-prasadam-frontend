import { describe, expect, it } from 'vitest'
import { formatCurrency } from './formatCurrency.ts'
import {
  normalizeIndianPhone,
  validateCollectionDate,
  validateDevoteeName,
  validateIndianPhone,
  validateOrderForm,
} from './orderValidation.ts'

describe('formatCurrency', () => {
  it('formats INR amounts with en-IN grouping and no decimals', () => {
    expect(formatCurrency(250)).toBe('₹250')
    expect(formatCurrency(1250)).toBe('₹1,250')
  })
})

describe('orderValidation', () => {
  it('accepts Malayalam names with virama and zero-width joiners and requires at least one letter', () => {
    expect(validateDevoteeName('അനന്തകൃഷ്ണൻ നായർ')).toBeUndefined()
    expect(validateDevoteeName('ലക്ഷ്മി\u200D പിള്ള')).toBeUndefined()
    expect(validateDevoteeName('ക\u200C')).toBeUndefined()

    expect(validateDevoteeName('A')).toBeDefined()
    expect(validateDevoteeName('.. --')).toBeDefined()
    expect(validateDevoteeName('12345')).toBeDefined()
    expect(validateDevoteeName('അ'.repeat(61))).toBeDefined()
  })

  it('accepts optional +91 and spaces and normalises to 10 digits', () => {
    expect(normalizeIndianPhone('+91 98470 12345')).toBe('9847012345')
    expect(normalizeIndianPhone(' 98470 12345 ')).toBe('9847012345')

    expect(validateIndianPhone('+91 98470 12345')).toBeUndefined()
    expect(validateIndianPhone('9847012345')).toBeUndefined()
    expect(validateIndianPhone('5847012345')).toBeDefined()
    expect(validateIndianPhone('984701234')).toBeDefined()
    expect(validateIndianPhone('+91 98470abcde')).toBeDefined()
  })

  it('rejects empty, impossible, and past dates in local time', () => {
    const today = new Date(2026, 11, 22)
    expect(validateCollectionDate('2026-12-22', today)).toBeUndefined()
    expect(validateCollectionDate('2026-12-23', today)).toBeUndefined()

    expect(validateCollectionDate('', today)).toBeDefined()
    expect(validateCollectionDate('2026-02-30', today)).toBeDefined()
    expect(validateCollectionDate('2026-13-01', today)).toBeDefined()
    expect(validateCollectionDate('2026-12-21', today)).toBeDefined()
  })

  it('returns per-field errors for invalid form values', () => {
    const errors = validateOrderForm(
      {
        devoteeName: ' ',
        devoteePhone: '123',
        counterId: '',
        collectionDate: '2026-02-30',
      },
      new Date(2026, 11, 22),
    )
    expect(errors.devoteeName).toBeDefined()
    expect(errors.devoteePhone).toBeDefined()
    expect(errors.counterId).toBeDefined()
    expect(errors.collectionDate).toBeDefined()
  })
})
