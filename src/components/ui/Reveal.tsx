'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Delay before the reveal transition starts, in milliseconds. */
  delay?: number;
  /** Render as a different element, e.g. `section` or `li`. */
  as?: 'div' | 'section' | 'li' | 'article';
  children: React.ReactNode;
}

/**
 * Scroll-triggered fade-and-rise wrapper.
 *
 * Content renders visible on the server and on first paint, so nothing is
 * hidden if JavaScript fails. Once mounted, an element that starts below the
 * fold is marked "armed" (hidden) and then revealed as soon as it enters the
 * viewport — including when the user jumps straight past it. Honours
 * `prefers-reduced-motion`.
 */
export function Reveal({
  delay = 0,
  as = 'div',
  className,
  style,
  children,
  ...props
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [armed, setArmed] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setVisible(true);
      return;
    }

    // Only hide elements that start below the viewport, so above-the-fold
    // content never flickers.
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9) {
      setVisible(true);
      return;
    }

    setArmed(true);
    let frame = 0;

    const check = () => {
      frame = 0;
      const current = ref.current;
      if (!current) return;
      // Reveal once the element's top edge crosses 90% of the viewport height.
      // This also covers elements the user has already scrolled past.
      if (current.getBoundingClientRect().top < window.innerHeight * 0.9) {
        setVisible(true);
        cleanup();
      }
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(check);
    };

    const cleanup = () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    check();

    return cleanup;
  }, []);

  const Tag = as as 'div';

  return (
    <Tag
      ref={ref as React.Ref<HTMLDivElement>}
      className={cn('reveal', armed && 'is-armed', visible && 'is-visible', className)}
      style={{ transitionDelay: visible ? `${delay}ms` : undefined, ...style }}
      {...props}
    >
      {children}
    </Tag>
  );
}
