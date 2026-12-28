import { useEffect, useRef } from 'react';

const TARGETS = 'button, a, label, select, summary, [role="button"], [data-spark]';

/** One delegated listener gives every button, link and card the same click response. */
export function ClickSparks() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = (event.target as Element | null)?.closest?.(TARGETS);
      if (!target || !host.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      let { clientX: x, clientY: y } = event;
      if (event.detail === 0) {
        // Keyboard activation has no pointer position
        const box = target.getBoundingClientRect();
        x = box.left + box.width / 2;
        y = box.top + box.height / 2;
      }
      for (let i = 0; i < 10; i++) {
        const spark = document.createElement('i');
        spark.className = i % 3 ? 'spark' : 'spark spark--star';
        spark.style.left = `${x}px`;
        spark.style.top = `${y}px`;
        host.current.append(spark);
        const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.5;
        const reach = 26 + Math.random() * 30;
        spark.animate(
          [
            { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
            { transform: `translate(calc(-50% + ${Math.cos(angle) * reach}px), calc(-50% + ${Math.sin(angle) * reach + 8}px)) scale(0) rotate(140deg)`, opacity: 0 },
          ],
          { duration: 480 + Math.random() * 220, easing: 'cubic-bezier(.15,.7,.3,1)' },
        ).onfinish = () => spark.remove();
      }
    };
    addEventListener('click', onClick, true);
    return () => removeEventListener('click', onClick, true);
  }, []);
  return <div ref={host} className="sparks" aria-hidden="true" />;
}
