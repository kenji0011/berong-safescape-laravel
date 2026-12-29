'use client'

import * as React from 'react'
import * as SliderPrimitive from '@radix-ui/react-slider'

import { cn } from '@/lib/utils'

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  onPointerDown,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root>) {
  const [isDragging, setIsDragging] = React.useState(false)

  const _values = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? defaultValue
          : [min, max],
    [value, defaultValue, min, max],
  )

  React.useEffect(() => {
    if (!isDragging) return
    const stopDragging = () => setIsDragging(false)
    window.addEventListener('pointerup', stopDragging)
    window.addEventListener('pointercancel', stopDragging)
    return () => {
      window.removeEventListener('pointerup', stopDragging)
      window.removeEventListener('pointercancel', stopDragging)
    }
  }, [isDragging])

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      onPointerDown={(e) => {
        if (!props.disabled) setIsDragging(true)
        onPointerDown?.(e)
      }}
      className={cn(
        'relative flex w-full touch-none items-center select-none py-2.5 cursor-pointer data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col data-[orientation=vertical]:py-0 data-[orientation=vertical]:px-2.5',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className={
          'bg-slate-200/95 dark:bg-slate-700/80 relative grow overflow-hidden rounded-full data-[orientation=horizontal]:h-[6px] data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-[6px]'
        }
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className={
            'bg-[#ff4b3e] dark:bg-[#ff5a4e] absolute rounded-full data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full'
          }
        />
      </SliderPrimitive.Track>
      {Array.from({ length: _values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          className={cn(
            'block h-[22px] w-[34px] shrink-0 rounded-full bg-[#ffffff] border border-black/[0.06] dark:border-white/20 cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ff4b3e]/25 disabled:pointer-events-none transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]',
            isDragging
              ? 'scale-[1.24] shadow-[0_6px_16px_rgba(0,0,0,0.28),0_1px_3px_rgba(0,0,0,0.14)]'
              : 'shadow-[0_2px_7px_rgba(0,0,0,0.22),0_0.5px_1.5px_rgba(0,0,0,0.12)] hover:scale-[1.06]',
          )}
        />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider }
