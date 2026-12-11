import { createBrowserRouter } from 'react-router';
import { AuthPage } from '../features/auth/AuthPage';
import { ProfilePage } from '../features/auth/ProfilePage';
import { FoundationPage } from '../features/foundation/FoundationPage';
import { NotFoundPage } from '../features/foundation/NotFoundPage';
import { ListingFormPage } from '../features/seller/ListingFormPage';
import { SellerDashboardPage } from '../features/seller/SellerDashboardPage';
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
    path: '/seller',
    element: <SellerDashboardPage />,
  },
  {
    path: '/seller/listings/new',
    element: <ListingFormPage />,
  },
  {
    path: '/seller/listings/:id/edit',
    element: <ListingFormPage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
