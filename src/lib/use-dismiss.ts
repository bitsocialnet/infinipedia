import { useEffect, useEffectEvent, type RefObject } from 'react';

// Closes a menu when the reader clicks or moves focus somewhere else.
export function useDismiss(box: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  const leave = useEffectEvent((event: Event) => {
    if (!box.current?.contains(event.target as Node)) close();
  });
  useEffect(() => {
    if (!open) return;
    document.addEventListener('pointerdown', leave);
    document.addEventListener('focusin', leave);
    return () => {
      document.removeEventListener('pointerdown', leave);
      document.removeEventListener('focusin', leave);
    };
  }, [open]);
}
