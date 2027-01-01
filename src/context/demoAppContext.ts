import { createContext, useContext } from 'react';
import type { NoticeItem } from '@/data/demoCalendar';
import type { ChatMessage } from '@/data/demoRegulations';

export interface DemoAppContextValue {
  authenticated: boolean;
  dark: boolean;
  msgs: ChatMessage[];
  busy: boolean;
  timeText: string;
  navOff: boolean;
  bellOpen: boolean;
  userOpen: boolean;
  notices: readonly NoticeItem[];
  toggleTheme: () => void;
  toggleNav: () => void;
  toggleBell: () => void;
  toggleUser: () => void;
  extendSession: () => void;
  login: () => void;
  logout: (message?: string) => void;
  goHome: () => void;
  goChat: () => void;
  say: (message: string) => void;
  ask: (raw: string) => boolean;
  newChat: () => void;
}

export const DemoAppContext = createContext<DemoAppContextValue | null>(null);

export function useDemoApp(): DemoAppContextValue {
  const ctx = useContext(DemoAppContext);
  if (!ctx) throw new Error('useDemoApp must be used within DemoAppProvider');
  return ctx;
}
