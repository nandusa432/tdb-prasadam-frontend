import type { ComponentPropsWithRef, ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary'

interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant
  children: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-temple-action text-temple-bg hover:bg-temple-action-hover border border-temple-action',
  secondary:
    'bg-temple-surface text-temple-action border border-temple-action hover:bg-temple-bg',
}

export function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-10 items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temple-action disabled:cursor-not-allowed disabled:border-temple-border disabled:bg-[#E7DAC0] disabled:text-temple-ink ${VARIANT_CLASSES[variant]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  )
}
