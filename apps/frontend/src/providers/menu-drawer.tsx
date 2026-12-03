'use client';

import { createContext, type ReactNode, useContext, useState } from 'react';

const Context = createContext<{ open: boolean; setOpen: (open: boolean) => void } | null>(null);

export function MenuDrawerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <Context.Provider value={{ open, setOpen }}>{children}</Context.Provider>;
}

export function useMenuDrawer() {
  const context = useContext(Context);
  if (!context) throw new Error('The menu drawer provider is missing');
  return context;
}
