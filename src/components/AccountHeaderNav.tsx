import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';

export interface AccountNavItem {
  id: string;
  label: string;
  href?: string;
  onClick: () => void;
  active?: boolean;
  /** Pin to visible desktop bar (active items are automatically pinned). 'end' keeps trailing CTA at end. */
  pin?: boolean | 'end';
  className: string;
  mobileClassName?: string;
  icon?: ReactNode;
  disabled?: boolean;
  testId?: string;
}

interface AccountHeaderNavProps {
  items: AccountNavItem[];
  dir?: 'rtl' | 'ltr';
  ariaLabel?: string;
  moreLabel?: string;
  menuLabel?: string;
  closeMenuLabel?: string;
  activeBadgeLabel?: string;
  theme?: 'dark' | 'light';
}

export function AccountHeaderNav({
  items,
  dir = 'rtl',
  ariaLabel,
  moreLabel,
  menuLabel,
  closeMenuLabel,
  activeBadgeLabel,
  theme = 'dark',
}: AccountHeaderNavProps) {
  const isRtl = dir === 'rtl';
  const resolvedMoreLabel = moreLabel ?? (isRtl ? 'المزيد' : 'More');
  const resolvedMenuLabel = menuLabel ?? (isRtl ? 'القائمة' : 'Menu');
  const resolvedCloseLabel = closeMenuLabel ?? (isRtl ? 'إغلاق' : 'Close');
  const resolvedActiveBadge = activeBadgeLabel ?? (isRtl ? 'الحالي' : 'Active');

  const containerRef = useRef<HTMLDivElement>(null);
  const measureRowRef = useRef<HTMLDivElement>(null);
  const moreMeasureRef = useRef<HTMLSpanElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [availableWidth, setAvailableWidth] = useState<number>(0);
  const [itemWidths, setItemWidths] = useState<Record<string, number>>({});
  const [moreButtonWidth, setMoreButtonWidth] = useState<number>(96);

  const measure = useCallback(() => {
    const containerEl = containerRef.current;
    const measureEl = measureRowRef.current;
    if (!containerEl || !measureEl) return;

    const nextAvailable = containerEl.getBoundingClientRect().width;
    const nextWidths: Record<string, number> = {};
    const nodes = measureEl.querySelectorAll<HTMLElement>('[data-measure-id]');
    nodes.forEach((node) => {
      const id = node.dataset.measureId;
      if (id) {
        nextWidths[id] = Math.ceil(node.getBoundingClientRect().width);
      }
    });

    const moreWidth = moreMeasureRef.current
      ? Math.ceil(moreMeasureRef.current.getBoundingClientRect().width) + 8
      : 96;

    setAvailableWidth(nextAvailable);
    setItemWidths(nextWidths);
    setMoreButtonWidth(moreWidth);
  }, []);

  useLayoutEffect(() => {
    measure();

    const containerEl = containerRef.current;
    if (!containerEl || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      measure();
    });
    ro.observe(containerEl);

    let cancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      (document as Document & { fonts?: { ready?: Promise<unknown> } }).fonts?.ready
        ?.then(() => {
          if (!cancelled) measure();
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [measure, items]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setMoreOpen(false);
      }
      if (
        mobileDrawerRef.current &&
        !mobileDrawerRef.current.contains(target) &&
        mobileToggleRef.current &&
        !mobileToggleRef.current.contains(target)
      ) {
        setMobileOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const { visibleLeadingItems, visibleEndItems, overflowItems } = useMemo(() => {
    const gap = 8; // Tailwind gap-2
    const activeItems = items.filter((item) => item.active || item.pin === true);
    const endPinnedItems = items.filter((item) => !item.active && item.pin === 'end');
    const flexItems = items.filter((item) => !item.active && !item.pin);

    // Total width if everything fits without the "More" button
    const hasMeasurements = availableWidth > 0 && Object.keys(itemWidths).length > 0;
    if (!hasMeasurements) {
      // Initial pre-measurement fallback: keep pinned/active visible so nothing overflows
      return {
        visibleLeadingItems: activeItems,
        visibleEndItems: endPinnedItems,
        overflowItems: flexItems,
      };
    }

    const getW = (id: string) => itemWidths[id] ?? 110;
    const totalAllWidth =
      items.reduce((acc, item) => acc + getW(item.id), 0) +
      Math.max(0, items.length - 1) * gap;

    if (totalAllWidth <= availableWidth - 2) {
      return {
        visibleLeadingItems: items.filter((item) => item.pin !== 'end'),
        visibleEndItems: endPinnedItems,
        overflowItems: [] as AccountNavItem[],
      };
    }

    // Reserve space for pinned items + "More" dropdown trigger
    const pinnedItems = [...activeItems, ...endPinnedItems];
    const pinnedWidth =
      pinnedItems.reduce((acc, item) => acc + getW(item.id), 0) +
      pinnedItems.length * gap;
    let remaining = availableWidth - pinnedWidth - moreButtonWidth - gap - 4;

    const chosenFlexIds = new Set<string>();
    for (const item of flexItems) {
      const w = getW(item.id) + gap;
      if (remaining >= w) {
        chosenFlexIds.add(item.id);
        remaining -= w;
      } else {
        // Stop preserving original order cleanly without skipping into mismatched slots
        break;
      }
    }

    const leading: AccountNavItem[] = [];
    const overflow: AccountNavItem[] = [];
    for (const item of items) {
      if (item.pin === 'end' && !item.active) continue;
      if (item.active || item.pin === true || chosenFlexIds.has(item.id)) {
        leading.push(item);
      } else {
        overflow.push(item);
      }
    }

    return {
      visibleLeadingItems: leading,
      visibleEndItems: endPinnedItems,
      overflowItems: overflow,
    };
  }, [items, availableWidth, itemWidths, moreButtonWidth]);

  const activeItem = useMemo(() => items.find((i) => i.active), [items]);

  const isLight = theme === 'light';

  const renderDesktopItem = (item: AccountNavItem) => {
    const commonProps = {
      className: `${item.className} ${
        item.active ? 'ring-1 ring-emerald-400/50' : ''
      }`,
      'aria-current': item.active ? ('page' as const) : undefined,
      'data-testid': item.testId,
    };

    if (item.href) {
      return (
        <a
          key={item.id}
          href={item.href}
          onClick={(e) => {
            e.preventDefault();
            setMoreOpen(false);
            item.onClick();
          }}
          {...commonProps}
        >
          {item.icon}
          <span>{item.label}</span>
        </a>
      );
    }

    return (
      <button
        key={item.id}
        type="button"
        disabled={item.disabled}
        onClick={() => {
          setMoreOpen(false);
          item.onClick();
        }}
        {...commonProps}
      >
        {item.icon}
        <span>{item.label}</span>
      </button>
    );
  };

  return (
    <>
      {/* Desktop Adaptive Navigation (md+) */}
      <div
        ref={containerRef}
        className="hidden md:flex items-center justify-end gap-2 flex-1 min-w-0 relative"
      >
        {/* Hidden single-line measurement layer so item widths never cause visible overflow */}
        <div
          ref={measureRowRef}
          aria-hidden="true"
          className="pointer-events-none invisible fixed -top-[9999px] left-0 flex items-center gap-2 whitespace-nowrap"
        >
          {items.map((item) => (
            <span
              key={`m-${item.id}`}
              data-measure-id={item.id}
              className={item.className}
            >
              {item.icon}
              <span>{item.label}</span>
            </span>
          ))}
          <span
            ref={moreMeasureRef}
            className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>{resolvedMoreLabel}</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold">
              {items.length}
            </span>
            <ChevronDown className="w-3.5 h-3.5" />
          </span>
        </div>

        <nav
          aria-label={ariaLabel || (isRtl ? 'التنقل الرئيسي للحساب' : 'Account Navigation')}
          className="flex items-center gap-2 min-w-0"
        >
          {visibleLeadingItems.map(renderDesktopItem)}

          {overflowItems.length > 0 && (
            <div className="relative shrink-0" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                data-testid="desktop-nav-more-btn"
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isLight
                    ? 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800 dark:border-slate-700 dark:bg-slate-800/90 dark:hover:bg-slate-800 dark:text-slate-100'
                    : 'border-slate-700 bg-slate-800/90 hover:bg-slate-800 text-slate-100'
                }`}
              >
                <span>{resolvedMoreLabel}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                    isLight
                      ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-amber-300'
                      : 'bg-slate-700 text-amber-300'
                  }`}
                >
                  {overflowItems.length}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    moreOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  aria-label={resolvedMoreLabel}
                  className={`absolute ${
                    isRtl ? 'left-0' : 'right-0'
                  } top-full mt-2 w-64 max-h-[75vh] overflow-y-auto rounded-xl border p-1.5 shadow-2xl z-50 space-y-1 ${
                    isLight
                      ? 'bg-white border-slate-200 text-slate-800 dark:bg-[#111C2E] dark:border-slate-700 dark:text-slate-100'
                      : 'bg-[#111C2E] border-slate-700 text-slate-100'
                  }`}
                >
                  {overflowItems.map((item) => (
                    <button
                      key={`ov-${item.id}`}
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      onClick={() => {
                        setMoreOpen(false);
                        item.onClick();
                      }}
                      className={`w-full ${
                        isRtl ? 'text-right' : 'text-left'
                      } px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors disabled:opacity-50 ${
                        item.active
                          ? 'bg-[#0B5D4B] text-white'
                          : isLight
                            ? 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white'
                            : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0 truncate">
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.active && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-400/20 text-emerald-200 shrink-0">
                          {resolvedActiveBadge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {visibleEndItems.map(renderDesktopItem)}
        </nav>
      </div>

      {/* Mobile Collapsed Navigation (< md) */}
      <div className="flex md:hidden items-center gap-1.5 shrink-0">
        {activeItem && (
          <span
            className="px-2.5 py-1.5 rounded-lg bg-[#0B5D4B] text-white text-[11px] font-bold max-w-[120px] truncate shrink-0"
            aria-current="page"
            title={activeItem.label}
          >
            {activeItem.label}
          </span>
        )}

        <button
          ref={mobileToggleRef}
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? resolvedCloseLabel : resolvedMenuLabel}
          data-testid="account-mobile-menu-btn"
          className={`min-w-[44px] min-h-[40px] px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
            isLight
              ? 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100'
              : 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100'
          }`}
        >
          {mobileOpen ? (
            <X className="w-4 h-4 shrink-0" />
          ) : (
            <Menu className="w-4 h-4 shrink-0" />
          )}
          <span>{mobileOpen ? resolvedCloseLabel : resolvedMenuLabel}</span>
        </button>

        {mobileOpen && (
          <div
            ref={mobileDrawerRef}
            role="dialog"
            aria-label={ariaLabel || resolvedMenuLabel}
            className={`fixed top-16 left-0 right-0 z-50 border-b shadow-2xl px-4 py-3 space-y-1.5 max-h-[calc(100vh-4.25rem)] overflow-y-auto ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900 dark:bg-[#0F172A] dark:border-slate-800 dark:text-slate-100'
                : 'bg-[#0F172A] border-slate-800 text-slate-100'
            }`}
          >
            {items.map((item) => (
              <button
                key={`mob-${item.id}`}
                type="button"
                disabled={item.disabled}
                aria-current={item.active ? 'page' : undefined}
                onClick={() => {
                  setMobileOpen(false);
                  item.onClick();
                }}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors disabled:opacity-50 ${
                  isRtl ? 'text-right' : 'text-left'
                } ${
                  item.active
                    ? 'bg-[#0B5D4B] text-white border border-emerald-400/50'
                    : item.mobileClassName ||
                      (isLight
                        ? 'bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 dark:bg-slate-900/90 dark:hover:bg-slate-800 dark:text-slate-200 dark:border-slate-800'
                        : 'bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-800')
                }`}
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.active && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/15 text-amber-200 shrink-0">
                    {resolvedActiveBadge}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
