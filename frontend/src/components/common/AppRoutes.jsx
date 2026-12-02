import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { NotFoundPage, PageLoader } from '@/components/common/Feedback';
import { AdminRoute, GuestRoute, ProtectedRoute } from '@/components/common/RouteGuards';
import { AdminLayout } from '@/layouts/AdminLayout';
import { MainLayout } from '@/layouts/MainLayout';
import { UserLayout } from '@/layouts/UserLayout';

const HomePage = lazy(() => import('@/pages/userpage/HomePage'));
const EventListPage = lazy(() => import('@/pages/userpage/EventListPage'));
const EventDetailPage = lazy(() => import('@/pages/userpage/EventDetailPage'));
const LoginPage = lazy(() => import('@/pages/userpage/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/userpage/RegisterPage'));
const CreateEventPage = lazy(() => import('@/pages/userpage/CreateEventPage'));
const MyEventsPage = lazy(() => import('@/pages/userpage/MyEventsPage'));
const MyTicketsPage = lazy(() => import('@/pages/userpage/MyTicketsPage'));
const BookingPage = lazy(() => import('@/pages/userpage/BookingPage'));
const ProfilePage = lazy(() => import('@/pages/userpage/ProfilePage'));

const AdminDashboardPage = lazy(() => import('@/pages/adminpage/DashboardPage'));
const EventManagementPage = lazy(() => import('@/pages/adminpage/EventManagementPage'));
const EventApprovalPage = lazy(() => import('@/pages/adminpage/EventApprovalPage'));
const AdminCreateEventPage = lazy(() => import('@/pages/adminpage/CreateEventPage'));
const AdminEditEventPage = lazy(() => import('@/pages/adminpage/EditEventPage'));
const CategoryManagementPage = lazy(() => import('@/pages/adminpage/CategoryManagementPage'));
const UserManagementPage = lazy(() => import('@/pages/adminpage/UserManagementPage'));
const BookingManagementPage = lazy(() => import('@/pages/adminpage/BookingManagementPage'));
const AdminProfilePage = lazy(() => import('@/pages/adminpage/ProfilePage'));

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/events" element={<EventListPage />} />
          <Route path="/events/:slug" element={<EventDetailPage />} />

          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="/user" element={<ProtectedRoute />}>
          <Route element={<UserLayout />}>
            <Route index element={<Navigate to="/user/profile" replace />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="create-event" element={<CreateEventPage />} />
            <Route path="my-events" element={<MyEventsPage />} />
            <Route path="my-events/:id/edit" element={<CreateEventPage />} />
            <Route path="bookings" element={<BookingPage />} />
            <Route path="bookings/:id" element={<BookingPage />} />
            <Route path="my-tickets" element={<MyTicketsPage />} />
          </Route>
        </Route>

        <Route path="/admin" element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="events" element={<EventManagementPage />} />
            <Route path="events/create" element={<AdminCreateEventPage />} />
            <Route path="events/:id/edit" element={<AdminEditEventPage />} />
            <Route path="approvals" element={<EventApprovalPage />} />
            <Route path="categories" element={<CategoryManagementPage />} />
            <Route path="users" element={<UserManagementPage />} />
            <Route path="bookings" element={<BookingManagementPage />} />
            <Route
              path="payments"
              element={
                <BookingManagementPage
                  defaultStatus="pending_verification"
                  title="Verifikasi Pembayaran"
                  description="Periksa bukti transfer manual dari pembeli dan verifikasi untuk menerbitkan tiket."
                />
              }
            />
            <Route path="profile" element={<AdminProfilePage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
