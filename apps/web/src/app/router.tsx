import { createBrowserRouter } from 'react-router';
import { AuthPage } from '../features/auth/AuthPage';
import { ProfilePage } from '../features/auth/ProfilePage';
import { FoundationPage } from '../features/foundation/FoundationPage';
import { NotFoundPage } from '../features/foundation/NotFoundPage';
import { StorefrontPage } from '../features/sellers/StorefrontPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <FoundationPage />,
  },
  {
    path: '/auth',
    element: <AuthPage />,
  },
  {
    path: '/profile',
    element: <ProfilePage />,
  },
  {
    path: '/sellers/:sellerId',
    element: <StorefrontPage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
