import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AdminLayout } from '@/app/layouts/AdminLayout';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { UserLayout } from '@/app/layouts/UserLayout';
import { PageLoader } from '@/components/feedback/LoadingState';
import { AdminRoute, GuestRoute, ProtectedRoute } from '@/features/auth/components/RouteGuards';

const HomePage = lazy(() => import('@/features/events/pages/HomePage'));
const EventsPage = lazy(() => import('@/features/events/pages/EventsPage'));
const EventDetailPage = lazy(() => import('@/features/events/pages/EventDetailPage'));
const CategoriesPage = lazy(() => import('@/features/categories/pages/CategoriesPage'));
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage'));

const UserDashboardPage = lazy(() => import('@/features/dashboard/pages/UserDashboardPage'));
const MyEventsPage = lazy(() => import('@/features/events/pages/MyEventsPage'));
const CreateEventPage = lazy(() => import('@/features/events/pages/CreateEventPage'));
const EditMyEventPage = lazy(() => import('@/features/events/pages/EditMyEventPage'));
const MyOrdersPage = lazy(() => import('@/features/orders/pages/MyOrdersPage'));
const OrderDetailPage = lazy(() => import('@/features/orders/pages/OrderDetailPage'));
const MyTicketsPage = lazy(() => import('@/features/tickets/pages/MyTicketsPage'));
const ProfilePage = lazy(() => import('@/features/profile/pages/ProfilePage'));

const AdminDashboardPage = lazy(() => import('@/features/admin/pages/AdminDashboardPage'));
const AdminEventsPage = lazy(() => import('@/features/admin/pages/AdminEventsPage'));
const AdminCreateEventPage = lazy(() => import('@/features/admin/pages/AdminCreateEventPage'));
const AdminEditEventPage = lazy(() => import('@/features/admin/pages/AdminEditEventPage'));
const AdminSubmissionsPage = lazy(() => import('@/features/admin/pages/AdminSubmissionsPage'));
const AdminCategoriesPage = lazy(() => import('@/features/admin/pages/AdminCategoriesPage'));
const AdminUsersPage = lazy(() => import('@/features/admin/pages/AdminUsersPage'));
const AdminOrdersPage = lazy(() => import('@/features/admin/pages/AdminOrdersPage'));
const AdminPaymentsPage = lazy(() => import('@/features/admin/pages/AdminPaymentsPage'));

const NotFoundPage = lazy(() => import('@/components/feedback/NotFoundPage'));

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<PageLoader />}>{node}</Suspense>;
}

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: withSuspense(<HomePage />) },
      { path: '/events', element: withSuspense(<EventsPage />) },
      { path: '/events/:slug', element: withSuspense(<EventDetailPage />) },
      { path: '/categories', element: withSuspense(<CategoriesPage />) },
      {
        element: <GuestRoute />,
        children: [
          { path: '/login', element: withSuspense(<LoginPage />) },
          { path: '/register', element: withSuspense(<RegisterPage />) },
        ],
      },
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
  {
    path: '/dashboard',
    element: <ProtectedRoute />,
    children: [
      {
        element: <UserLayout />,
        children: [
          { index: true, element: withSuspense(<UserDashboardPage />) },
          { path: 'events', element: withSuspense(<MyEventsPage />) },
          { path: 'events/new', element: withSuspense(<CreateEventPage />) },
          { path: 'events/:id/edit', element: withSuspense(<EditMyEventPage />) },
          { path: 'orders', element: withSuspense(<MyOrdersPage />) },
          { path: 'orders/:id', element: withSuspense(<OrderDetailPage />) },
          { path: 'tickets', element: withSuspense(<MyTicketsPage />) },
          { path: 'profile', element: withSuspense(<ProfilePage />) },
        ],
      },
    ],
  },
  {
    path: '/admin',
    element: <AdminRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: withSuspense(<AdminDashboardPage />) },
          { path: 'events', element: withSuspense(<AdminEventsPage />) },
          { path: 'events/new', element: withSuspense(<AdminCreateEventPage />) },
          { path: 'events/:id/edit', element: withSuspense(<AdminEditEventPage />) },
          { path: 'submissions', element: withSuspense(<AdminSubmissionsPage />) },
          { path: 'categories', element: withSuspense(<AdminCategoriesPage />) },
          { path: 'users', element: withSuspense(<AdminUsersPage />) },
          { path: 'orders', element: withSuspense(<AdminOrdersPage />) },
          { path: 'payments', element: withSuspense(<AdminPaymentsPage />) },
        ],
      },
    ],
  },
]);
