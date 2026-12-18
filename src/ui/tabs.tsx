'use client';

import { useEffect, useState, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface TabItem {
  readonly id: string;
  readonly label: string;
  /** Small text after the label, e.g. a count or "ready". */
  readonly hint?: string;
  readonly content: ReactNode;
}

/**
 * Accessible tabs whose selection lives in the URL hash (`#resume`), so links can open a given tab
 * and the back button returns to it. Arrow keys move between tabs.
 */
export function Tabs({ items, label }: { items: readonly TabItem[]; label: string }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.slice(1);
      if (items.some((item) => item.id === hash)) setActive(hash);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
    };
  }, [items]);

  const select = (id: string) => {
    setActive(id);
    window.history.replaceState(null, '', `#${id}`);
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className="sticky top-14 z-10 -mx-1 mb-5 flex [scrollbar-width:none] gap-1 overflow-x-auto border-b border-border bg-canvas px-1 md:top-0"
        onKeyDown={(event) => {
          if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
          const index = items.findIndex((item) => item.id === active);
          const step = event.key === 'ArrowRight' ? 1 : -1;
          const next = items[(index + step + items.length) % items.length];
          if (!next) return;
          select(next.id);
          document.getElementById(`tab-${next.id}`)?.focus();
        }}
      >
        {items.map((item) => {
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => {
                select(item.id);
              }}
              className={cn(
                '-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
                selected
                  ? 'border-accent text-text'
                  : 'border-transparent text-muted hover:text-text',
              )}
            >
              {item.label}
              {item.hint && <span className="text-xs font-normal text-subtle">{item.hint}</span>}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          id={`panel-${item.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${item.id}`}
          hidden={item.id !== active}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
