import { useRef, type HTMLAttributes, type PointerEvent } from 'react';

/**
 * A row or grid with one glass bubble that glides to whichever `data-bubble` item the mouse is over.
 * It only listens inside its own box and only writes CSS variables, so React never re-renders.
 */
export function BubbleGroup({ children, className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  const bubble = useRef<HTMLSpanElement>(null);
  const current = useRef<HTMLElement | null>(null);

  const leave = () => { current.current = null; delete bubble.current!.dataset.on; };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const item = (event.target as Element).closest<HTMLElement>('[data-bubble]');
    const el = bubble.current!;
    if (!item) return leave();
    if (item !== current.current) {
      // The first item gets the bubble in place; later ones see it travel
      if (!current.current) el.style.transition = 'opacity .25s';
      el.style.width = `${item.offsetWidth}px`;
      el.style.height = `${item.offsetHeight}px`;
      el.style.transform = `translate(${item.offsetLeft}px, ${item.offsetTop}px)`;
      if (!current.current) { void el.offsetWidth; el.style.transition = ''; }
      el.dataset.on = '';
      current.current = item;
    }
    const box = item.getBoundingClientRect();
    el.style.setProperty('--px', `${event.clientX - box.left}px`);
    el.style.setProperty('--py', `${event.clientY - box.top}px`);
  };
  return (
    <div {...rest} className={`bubbles ${className}`} onPointerMove={move} onPointerLeave={leave}>
      <span ref={bubble} className="bubbles__bubble" aria-hidden="true" />
      {children}
    </div>
  );
}
