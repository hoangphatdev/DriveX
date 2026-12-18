import { createBrowserRouter } from 'react-router';
import { AppLayout } from '../components/layout/AppLayout';
import { AdminConsolePage } from '../features/admin/AdminConsolePage';
import { AdminMasterDataPage } from '../features/admin/AdminMasterDataPage';
import { AdminModerationPage } from '../features/admin/AdminModerationPage';
import { AdminReportsPage } from '../features/admin/AdminReportsPage';
import { AuthPage } from '../features/auth/AuthPage';
import { ProfilePage } from '../features/auth/ProfilePage';
import { BuyerDashboardPage } from '../features/buyer/BuyerDashboardPage';
import { ChatPage } from '../features/chat/ChatPage';
import { ComparisonPage } from '../features/comparison/ComparisonPage';
import { AboutPage } from '../features/content/AboutPage';
import { ContactPage } from '../features/content/ContactPage';
import { FaqPage } from '../features/content/FaqPage';
import { PrivacyPage } from '../features/content/PrivacyPage';
import { TermsPage } from '../features/content/TermsPage';
import { FoundationPage } from '../features/foundation/FoundationPage';
import { NotFoundPage } from '../features/foundation/NotFoundPage';
import { ListingDetailPage } from '../features/listings/ListingDetailPage';
import { MarketplacePage } from '../features/listings/MarketplacePage';
import { ListingFormPage } from '../features/seller/ListingFormPage';
import { SellerDashboardPage } from '../features/seller/SellerDashboardPage';
import { StorefrontPage } from '../features/sellers/StorefrontPage';
import { DepositDetailPage } from '../features/transactions/DepositDetailPage';
import { SmoothScrollProvider } from './smooth-scroll';

export const router = createBrowserRouter([
  {
    element: (
      <SmoothScrollProvider>
        <AppLayout />
      </SmoothScrollProvider>
    ),
    children: [
      {
        path: '/',
        element: <MarketplacePage />,
      },
      {
        path: '/compare',
        element: <ComparisonPage />,
      },
      {
        path: '/about',
        element: <AboutPage />,
      },
      {
        path: '/contact',
        element: <ContactPage />,
      },
      {
        path: '/faq',
        element: <FaqPage />,
      },
      {
        path: '/terms',
        element: <TermsPage />,
      },
      {
        path: '/privacy',
        element: <PrivacyPage />,
      },
      {
        path: '/foundation',
        element: <FoundationPage />,
      },
      {
        path: '/listings/:id',
        element: <ListingDetailPage />,
      },
      {
        path: '/buyer',
        element: <BuyerDashboardPage />,
      },
      {
        path: '/admin',
        element: <AdminModerationPage />,
      },
      {
        path: '/admin/reports',
        element: <AdminReportsPage />,
      },
      {
        path: '/admin/kyc-escrow',
        element: <AdminConsolePage />,
      },
      {
        path: '/deposits/:id',
        element: <DepositDetailPage />,
      },
      {
        path: '/chat',
        element: <ChatPage />,
      },
      {
        path: '/chat/:id',
        element: <ChatPage />,
      },
      {
        path: '/admin/master-data',
        element: <AdminMasterDataPage />,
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
    ],
  },
]);
