import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { playSound } from '../../lib/sound'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const variants: Record<Variant, string> = {
  primary: 'bg-accent-gradient text-white shadow-[0_8px_24px_-8px_var(--gv-accent)] hover:brightness-110',
  secondary: 'bg-card2 text-fg hover:bg-[color-mix(in_srgb,var(--gv-card2)_80%,var(--gv-accent))] border border-line',
  ghost: 'text-muted hover:text-fg hover:bg-card2',
  danger: 'bg-bad/15 text-bad border border-bad/30 hover:bg-bad/25',
  outline: 'border border-accent/50 text-fg hover:bg-accent/10',
}
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2.5 rounded-xl',
  icon: 'h-10 w-10 rounded-xl',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  silent?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', className = '', silent, onClick, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={`inline-flex select-none items-center justify-center font-semibold transition duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={(e) => {
        if (!silent) playSound('click')
        onClick?.(e)
      }}
      {...rest}
    />
  )
})
