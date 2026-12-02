import { Outlet } from 'react-router-dom';
import { Footer } from '@/components/footer/Footer';
import { Navbar } from '@/components/navbar/Navbar';

export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
