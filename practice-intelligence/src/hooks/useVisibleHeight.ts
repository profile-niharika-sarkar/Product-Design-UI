import { useSyncExternalStore } from 'react';

const subscribe = (notify: () => void) => {
  const view = window.visualViewport;
  view?.addEventListener('resize', notify);
  return () => view?.removeEventListener('resize', notify);
};

/** Zero while someone is zoomed in: the smaller view is their choice, not a keyboard. */
const measure = () => {
  const view = window.visualViewport;
  return view && view.scale < 1.01 ? Math.round(view.height) : 0;
};

/**
 * The height that an on-screen keyboard leaves free, in pixels, or 0 when it can't be told.
 * Safari lays the keyboard over the page without resizing it, so `dvh` and media queries miss it.
 */
export const useVisibleHeight = () => useSyncExternalStore(subscribe, measure);
