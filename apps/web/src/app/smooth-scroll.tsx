import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useLocation, useNavigationType } from 'react-router';
import Lenis from 'lenis';

/**
 * Global smooth scrolling (Lenis).
 *
 * This is the same technique GSAP-based sites use for wheel smoothing
 * (GSAP's ScrollSmoother is Club-only; Motion has no wheel smoothing of its
 * own). The instance is exposed via `useSmoothScroll()` so GSAP
 * ScrollTrigger / Motion `useScroll` can be driven from the same clock
 * later without reworking the scroll setup.
 *
 * Behaviour notes:
 * - `prefers-reduced-motion` is honoured by Lenis itself
 *   (`respectReducedMotion`): smoothing and programmatic animations become
 *   instant while keyboard/scrollbar scrolling keeps working.
 * - Nested scrollers (chat list, drawers, tables) stay native: Lenis
 *   detects nested scrollable elements (`allowNestedScroll`) and elements
 *   can also opt out explicitly with `data-lenis-prevent`.
 * - Route changes scroll to the top instantly; back/forward navigation
 *   restores the previous position of the page left behind.
 */

export interface SmoothScrollContextValue {
  /** The Lenis instance, or `null` when smooth scrolling is unavailable. */
  lenis: Lenis | null;
  /** Smoothly scroll to a target (same targets Lenis accepts). */
  scrollTo: (target: number | string | HTMLElement) => void;
  /** Smoothly scroll back to the top of the page. */
  scrollToTop: () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  lenis: null,
  scrollTo: () => undefined,
  scrollToTop: () => undefined,
});

export function useSmoothScroll(): SmoothScrollContextValue {
  return useContext(SmoothScrollContext);
}

/** Sticky header height (AppHeader) + breathing room, used for anchors. */
const ANCHOR_OFFSET = -88;

function canUseSmoothScroll(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof ResizeObserver !== 'undefined' &&
    typeof window.requestAnimationFrame === 'function'
  );
}

export function SmoothScrollProvider({ children }: { children: ReactNode }): ReactElement {
  const location = useLocation();
  const navigationType = useNavigationType();
  const lenisRef = useRef<Lenis | null>(null);
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const positionsRef = useRef(new Map<string, number>());
  const previousRef = useRef<{ pathname: string; hash: string } | null>(null);

  useEffect(() => {
    if (!canUseSmoothScroll()) {
      return;
    }

    const instance = new Lenis({
      autoRaf: true,
      anchors: { offset: ANCHOR_OFFSET },
      allowNestedScroll: true,
      respectReducedMotion: true,
      stopInertiaOnNavigate: true,
    });
    lenisRef.current = instance;
    setLenis(instance);

    return () => {
      instance.destroy();
      lenisRef.current = null;
      setLenis(null);
    };
  }, []);

  const scrollTo = useCallback((target: number | string | HTMLElement) => {
    const instance = lenisRef.current;
    if (instance) {
      instance.scrollTo(target);
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target });
    } else if (typeof target === 'string') {
      document.querySelector(target)?.scrollIntoView();
    } else {
      target.scrollIntoView();
    }
  }, []);

  const scrollToTop = useCallback(() => {
    scrollTo(0);
  }, [scrollTo]);

  // Scroll management on navigation. Runs after the new page has rendered,
  // while the window still sits at the previous page's scroll position.
  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = { pathname: location.pathname, hash: location.hash };

    if (!previous) {
      // First mount: keep the browser's initial/restored position.
      return;
    }

    const currentScroll = lenisRef.current?.scroll ?? window.scrollY;
    positionsRef.current.set(previous.pathname, currentScroll);

    const pathnameChanged = previous.pathname !== location.pathname;
    const hashChanged = previous.hash !== location.hash;
    if (!pathnameChanged && !hashChanged) {
      return;
    }

    const instantScroll = (top: number) => {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(top, { immediate: true, force: true });
      } else {
        window.scrollTo({ top, behavior: 'auto' });
      }
    };

    if (location.hash) {
      const target = document.querySelector(location.hash);
      if (target) {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(target, { offset: ANCHOR_OFFSET });
        } else {
          target.scrollIntoView();
        }
        return;
      }
    }

    if (navigationType === 'POP' && pathnameChanged) {
      instantScroll(positionsRef.current.get(location.pathname) ?? 0);
      return;
    }

    if (pathnameChanged) {
      instantScroll(0);
    }
  }, [location.hash, location.pathname, navigationType]);

  const value = useMemo<SmoothScrollContextValue>(
    () => ({ lenis, scrollTo, scrollToTop }),
    [lenis, scrollTo, scrollToTop],
  );

  return <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>;
}
