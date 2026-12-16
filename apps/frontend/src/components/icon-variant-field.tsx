'use client';

import { useT } from 'next-i18next/client';
import { useState } from 'react';
import { BsChevronDown } from 'react-icons/bs';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Field, FieldLabel } from '@/components/ui/field';

type IconVariantFieldProps = { variants: string[]; defaultValue: string | undefined; disabled: boolean };

export function IconVariantField({ variants, defaultValue, disabled }: IconVariantFieldProps) {
  const { t } = useT('common');
  const [selected, setSelected] = useState(defaultValue);
  const shown = selected ?? variants[0];

  return (
    <Field>
      <FieldLabel htmlFor="iconVariant">{t('app.iconVariant')}</FieldLabel>
      <input type="hidden" name="iconVariant" value={selected ?? ''} />
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button id="iconVariant" type="button" variant="outline" className="justify-between" disabled={disabled} />}>
          {shown}
          <BsChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup value={shown} onValueChange={setSelected}>
            {variants.map((variant) => (
              <DropdownMenuRadioItem key={variant} value={variant} closeOnClick>
                {variant}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </Field>
  );
}
