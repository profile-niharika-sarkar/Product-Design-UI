import { useEffect, type RefObject } from 'react';

/**
 * Two small courtesies for everything inside `root`. Cards (`.reveal`) arrive as they scroll into view,
 * one after the other, and light up around the pointer. Both are only classes and variables; the
 * movement is in CSS, where the reduced motion setting switches it off.
 */
export function useLiveliness(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const show = (cards: Element[]) =>
      cards.forEach((card, index) => {
        (card as HTMLElement).style.setProperty('--order', String(index));
        card.setAttribute('data-seen', '');
      });
    const watcher = new IntersectionObserver((entries) => {
      const arrived = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
      arrived.forEach((card) => watcher.unobserve(card));
      show(arrived);
    });
    // Runs before the next paint, so what is already in view never shows first and then arrives.
    const look = () => {
      const fresh = [...element.querySelectorAll('.reveal:not([data-seen], [data-waiting])')];
      const visible = fresh.filter((card) => card.getBoundingClientRect().top < window.innerHeight);
      show(visible);
      for (const card of fresh) {
        if (visible.includes(card)) continue;
        card.setAttribute('data-waiting', '');
        watcher.observe(card);
      }
    };
    look();
    const changes = new MutationObserver(look);
    changes.observe(element, { childList: true, subtree: true });
    const light = (event: PointerEvent) => {
      const card = (event.target as Element).closest?.<HTMLElement>('.reveal');
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - box.left}px`);
      card.style.setProperty('--my', `${event.clientY - box.top}px`);
    };
    element.addEventListener('pointermove', light, { passive: true });
    return () => {
      watcher.disconnect();
      changes.disconnect();
      element.removeEventListener('pointermove', light);
    };
  }, [root]);
}
