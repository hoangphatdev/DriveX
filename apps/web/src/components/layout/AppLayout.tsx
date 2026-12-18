import type { ReactElement } from 'react';
import { Outlet } from 'react-router';
import { AppFooter } from './AppFooter';
import { AppHeader } from './AppHeader';

/**
 * Shared chrome for every route: global navigation header, the routed page
 * and the site footer. Keeping it in one layout guarantees new pages get the
 * same header/footer without repeating them in each page component.
 */
export function AppLayout(): ReactElement {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <AppHeader />
      <div className="flex-1">
        <Outlet />
      </div>
      <AppFooter />
    </div>
  );
}
