'use client';

import { Slider as SliderPrimitive } from '@base-ui/react/slider';
import { PipetteIcon } from 'lucide-react';
import { type PointerEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

type Hsv = { h: number; s: number; v: number };

function toHex({ h, s, v }: Hsv): string {
  return `#${[5, 3, 1]
    .map((offset) => {
      const k = (offset + h / 60) % 6;
      return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))))
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;
}

function toHsv(hex: string): Hsv {
  const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  const sector = delta === 0 ? 0 : max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return { h: (sector * 60 + 360) % 360, s: max === 0 ? 0 : delta / max, v: max };
}

const isHex = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value);

type ColorPickerProps = { id: string; name: string; defaultValue?: string; clearLabel: string; disabled?: boolean };

function ColorPicker({ id, name, defaultValue, clearLabel, disabled }: ColorPickerProps) {
  const [text, setText] = useState(defaultValue ?? '');
  const [hsv, setHsv] = useState(() => toHsv(defaultValue ?? '#5c5cae'));

  function pick(next: Hsv) {
    setHsv(next);
    setText(toHex(next));
  }

  function type(next: string) {
    setText(next);
    if (isHex(next)) setHsv(toHsv(next));
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (event.type === 'pointerdown') event.currentTarget.setPointerCapture(event.pointerId);
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const area = event.currentTarget.getBoundingClientRect();
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    pick({ h: hsv.h, s: clamp((event.clientX - area.left) / area.width), v: 1 - clamp((event.clientY - area.top) / area.height) });
  }

  return (
    <Popover>
      <input type="hidden" name={name} value={text} />
      <PopoverTrigger render={<Button id={id} type="button" variant="outline" className="w-fit" disabled={disabled} />}>
        <span className="size-4 rounded-full border" style={{ backgroundColor: isHex(text) ? text : 'transparent' }} />
        <span className="font-mono">{text || clearLabel}</span>
      </PopoverTrigger>
      <PopoverContent className="w-64 gap-3 p-3">
        <div
          className="relative h-40 w-full cursor-crosshair touch-none rounded-md border"
          style={{
            background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), ${toHex({ h: hsv.h, s: 1, v: 1 })}`,
          }}
          onPointerDown={drag}
          onPointerMove={drag}
        >
          <span
            className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-white shadow-sm ring-1 ring-black/10"
            style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }}
          />
        </div>
        <SliderPrimitive.Root value={hsv.h} max={359} onValueChange={(h) => pick({ ...hsv, h: Array.isArray(h) ? h[0] : h })}>
          <SliderPrimitive.Control className="flex h-4 w-full touch-none items-center">
            <SliderPrimitive.Track className="h-3 w-full rounded-full bg-[linear-gradient(to_right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]">
              <SliderPrimitive.Thumb className="size-4 rounded-full border-2 border-white bg-white shadow-sm ring-1 ring-black/10 outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </SliderPrimitive.Track>
          </SliderPrimitive.Control>
        </SliderPrimitive.Root>
        <div className="flex items-center gap-2">
          {typeof window !== 'undefined' && 'EyeDropper' in window && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Sample color"
              onClick={async () => type((await new (window as any).EyeDropper().open()).sRGBHex)}
            >
              <PipetteIcon aria-hidden="true" />
            </Button>
          )}
          <Input className="font-mono" value={text} maxLength={7} onChange={(event) => type(event.target.value)} />
        </div>
        <Button type="button" variant="ghost" onClick={() => setText('')}>
          {clearLabel}
        </Button>
      </PopoverContent>
    </Popover>
  );
}

export { ColorPicker };
