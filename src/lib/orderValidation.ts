import { formatLocalDate } from '../api/index.ts'

export type OrderFormField =
  | 'devoteeName'
  | 'devoteePhone'
  | 'counterId'
  | 'collectionDate'

export interface OrderFormValues {
  devoteeName: string
  devoteePhone: string
  counterId: string
  collectionDate: string
}

export type OrderFormErrors = Partial<Record<OrderFormField, string>>

const ALLOWED_NAME_REGEX = /^[\p{L}\p{M}\u200C\u200D .'-]+$/u
const HAS_LETTER_REGEX = /\p{L}/u
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/

export function validateDevoteeName(value: string): string | undefined {
  const trimmed = value.trim()
  if (trimmed.length < 2 || trimmed.length > 60) {
    return 'Name must be between 2 and 60 characters.'
  }
  if (!ALLOWED_NAME_REGEX.test(trimmed) || !HAS_LETTER_REGEX.test(trimmed)) {
    return 'Enter a valid name using letters (including Malayalam).'
  }
  return undefined
}

export function normalizeIndianPhone(value: string): string {
  const withoutSpaces = value.replace(/\s+/g, '')
  if (withoutSpaces.startsWith('+91')) {
    return withoutSpaces.slice(3)
  }
  return withoutSpaces
}

export function validateIndianPhone(value: string): string | undefined {
  const normalized = normalizeIndianPhone(value)
  if (!INDIAN_MOBILE_REGEX.test(normalized)) {
    return 'Enter a valid 10-digit Indian mobile number (optional +91).'
  }
  return undefined
}

export function validateCounterId(value: string): string | undefined {
  if (!value.trim()) {
    return 'Please select a collection counter.'
  }
  return undefined
}

function isRealCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

export function validateCollectionDate(
  value: string,
  referenceDate: Date = new Date(),
): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) {
    return 'Please choose a collection date.'
  }
  if (!isRealCalendarDate(trimmed)) {
    return 'Enter a valid calendar date.'
  }
  const todayLocal = formatLocalDate(referenceDate)
  if (trimmed < todayLocal) {
    return 'Collection date must be today or later.'
  }
  return undefined
}

export function validateOrderForm(
  values: OrderFormValues,
  referenceDate: Date = new Date(),
): OrderFormErrors {
  const errors: OrderFormErrors = {}

  const nameError = validateDevoteeName(values.devoteeName)
  if (nameError) errors.devoteeName = nameError

  const phoneError = validateIndianPhone(values.devoteePhone)
  if (phoneError) errors.devoteePhone = phoneError

  const counterError = validateCounterId(values.counterId)
  if (counterError) errors.counterId = counterError

  const dateError = validateCollectionDate(values.collectionDate, referenceDate)
  if (dateError) errors.collectionDate = dateError

  return errors
}
