'use client';

import { CalendarIcon } from 'lucide-react';
import { useT } from 'next-i18next/client';
import { useState } from 'react';
import { enUS, ja } from 'react-day-picker/locale';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

type ExpirationPickerProps = {
  id: string;
  value: Date | undefined;
  onChange: (date: Date | undefined) => void;
  disabled?: boolean;
};

export function ExpirationPicker({ id, value, onChange, disabled }: ExpirationPickerProps) {
  const { t, i18n } = useT('common');
  const [open, setOpen] = useState(false);
  const select = (date: Date | undefined) => {
    onChange(date);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button id={id} type="button" variant="outline" className="justify-start" disabled={disabled} />}>
        <CalendarIcon />
        {value ? value.toLocaleDateString(i18n.language) : t('settings.expiresNever')}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto">
        <Calendar mode="single" locale={i18n.language === 'ja' ? ja : enUS} selected={value} onSelect={select} disabled={{ before: new Date() }} />
        <Button type="button" variant="ghost" onClick={() => select(undefined)}>
          {t('settings.expiresNever')}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
