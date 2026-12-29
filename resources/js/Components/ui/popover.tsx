'use client'

import * as React from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'

import { cn } from '@/lib/utils'

const EXIT_DURATION_MS = 210

interface PopoverAnimContextValue {
  isOpen: boolean
  isClosing: boolean
}

const PopoverAnimContext = React.createContext<PopoverAnimContextValue>({
  isOpen: false,
  isClosing: false,
})

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function Popover({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  const isControlled = openProp !== undefined
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const isOpen = isControlled ? !!openProp : uncontrolledOpen
  const [isClosing, setIsClosing] = React.useState(false)
  const closeTimerRef = React.useRef<number | null>(null)
  const prevOpenRef = React.useRef(isOpen)

  const clearCloseTimer = React.useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const startClosing = React.useCallback(() => {
    clearCloseTimer()
    if (prefersReducedMotion()) {
      setIsClosing(false)
      return
    }
    setIsClosing(true)
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      setIsClosing(false)
    }, EXIT_DURATION_MS)
  }, [clearCloseTimer])

  React.useEffect(() => {
    if (prevOpenRef.current && !isOpen) {
      startClosing()
    } else if (isOpen) {
      clearCloseTimer()
      setIsClosing(false)
    }
    prevOpenRef.current = isOpen
  }, [isOpen, startClosing, clearCloseTimer])

  React.useEffect(() => () => clearCloseTimer(), [clearCloseTimer])

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        clearCloseTimer()
        setIsClosing(false)
        if (!isControlled) setUncontrolledOpen(true)
        onOpenChange?.(true)
      } else {
        if (!isControlled) setUncontrolledOpen(false)
        startClosing()
        onOpenChange?.(false)
      }
    },
    [isControlled, onOpenChange, clearCloseTimer, startClosing],
  )

  return (
    <PopoverAnimContext.Provider value={{ isOpen, isClosing }}>
      <PopoverPrimitive.Root
        data-slot="popover"
        open={isOpen || isClosing}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </PopoverAnimContext.Provider>
  )
}

function PopoverTrigger({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  const { isClosing } = React.useContext(PopoverAnimContext)
  return (
    <PopoverPrimitive.Trigger
      data-slot="popover-trigger"
      data-closing={isClosing ? 'true' : undefined}
      {...props}
    />
  )
}

function PopoverContent({
  className,
  align = 'center',
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  const { isClosing } = React.useContext(PopoverAnimContext)
  const isCustomAnimated = className?.includes('animate-ios-popover')

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        data-closing={isClosing ? 'true' : undefined}
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'bg-popover text-popover-foreground z-50 w-72 rounded-xl border p-4 shadow-xl outline-hidden',
          !isCustomAnimated && 'animate-ios-popover',
          isClosing && 'pointer-events-none',
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}

function PopoverAnchor({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />
}

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor }
