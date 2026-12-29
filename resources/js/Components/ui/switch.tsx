'use client'

import * as React from 'react'
import * as SwitchPrimitive from '@radix-ui/react-switch'

import { cn } from '@/lib/utils'

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'peer group relative inline-flex h-[30px] w-[52px] shrink-0 cursor-pointer items-center rounded-full p-[3px] shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)] transition-colors duration-250 outline-none data-[state=checked]:bg-[#34C759] data-[state=unchecked]:bg-slate-300/85 dark:data-[state=unchecked]:bg-slate-700/90 focus-visible:ring-4 focus-visible:ring-[#34C759]/25 disabled:cursor-not-allowed disabled:opacity-45',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={
          'pointer-events-none block h-[24px] w-[30px] rounded-full bg-[#ffffff] shadow-[0_2px_6px_rgba(0,0,0,0.22),0_0.5px_1.5px_rgba(0,0,0,0.12)] ring-0 transition-transform duration-300 ease-[cubic-bezier(0.34,1.35,0.64,1)] group-active:scale-x-[1.12] data-[state=checked]:translate-x-[16px] data-[state=unchecked]:translate-x-0'
        }
      />
    </SwitchPrimitive.Root>
  )
}

interface CupertinoToggleProps {
  checked: boolean
  activeColor?: string
  size?: 'default' | 'sm'
  className?: string
}

/**
 * Pure visual iOS / Cupertino 26 pill toggle for clickable setting rows.
 * Zero GPU blur cost — pure transform + background transition.
 */
function CupertinoToggle({
  checked,
  activeColor = 'bg-[#34C759]',
  size = 'default',
  className,
}: CupertinoToggleProps) {
  const isSm = size === 'sm'
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full p-[3px] shadow-[inset_0_1px_2px_rgba(0,0,0,0.14)] transition-colors duration-250',
        isSm ? 'h-[26px] w-[46px]' : 'h-[30px] w-[52px]',
        checked ? activeColor : 'bg-slate-300/85 dark:bg-slate-700/90',
        className,
      )}
    >
      <span
        className={cn(
          'block rounded-full bg-[#ffffff] shadow-[0_2px_6px_rgba(0,0,0,0.22),0_0.5px_1.5px_rgba(0,0,0,0.12)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.35,0.64,1)] group-active:scale-x-[1.12]',
          isSm ? 'h-[20px] w-[26px]' : 'h-[24px] w-[30px]',
          checked ? (isSm ? 'translate-x-[14px]' : 'translate-x-[16px]') : 'translate-x-0',
        )}
      />
    </span>
  )
}

export { Switch, CupertinoToggle }
