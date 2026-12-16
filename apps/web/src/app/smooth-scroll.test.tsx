import { fireEvent, render, screen } from '@testing-library/react';
import { Link, Route, Routes, MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SmoothScrollProvider, useSmoothScroll } from './smooth-scroll';

function Probe() {
  const { lenis, scrollToTop } = useSmoothScroll();
  return (
    <div>
      <span>{lenis ? 'lenis' : 'native'}</span>
      <Link to="/other">Đi trang khác</Link>
      <button type="button" onClick={scrollToTop}>
        Lên đầu trang
      </button>
    </div>
  );
}

function renderApp() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <SmoothScrollProvider>
        <Routes>
          <Route path="/" element={<Probe />} />
          <Route path="/other" element={<div>Trang khác</div>} />
        </Routes>
      </SmoothScrollProvider>
    </MemoryRouter>,
  );
}

describe('SmoothScrollProvider', () => {
  let scrollToSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // jsdom has no ResizeObserver, so the provider must fall back to native
    // scrolling instead of crashing.
    scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  });

  afterEach(() => {
    scrollToSpy.mockRestore();
  });

  it('falls back to native scrolling when Lenis is unavailable', () => {
    renderApp();

    expect(screen.getByText('native')).toBeInTheDocument();
    expect(scrollToSpy).not.toHaveBeenCalled();
  });

  it('scrolls to the top when the route changes', () => {
    renderApp();

    fireEvent.click(screen.getByText('Đi trang khác'));

    expect(screen.getByText('Trang khác')).toBeInTheDocument();
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });

  it('scrollToTop falls back to window.scrollTo', () => {
    renderApp();

    fireEvent.click(screen.getByRole('button', { name: 'Lên đầu trang' }));

    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0 });
  });
});
