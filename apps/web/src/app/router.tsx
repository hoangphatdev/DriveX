import { createBrowserRouter } from 'react-router';
import { FoundationPage } from '../features/foundation/FoundationPage';
import { NotFoundPage } from '../features/foundation/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <FoundationPage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
