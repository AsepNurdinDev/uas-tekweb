import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/common/PageElements';
import { APP_NAME, APP_TAGLINE } from '@/utils/api';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white no-print">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <BrandLogo />
            <p className="text-xs text-slate-500">{APP_TAGLINE}</p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-slate-600">
            <Link to="/" className="hover:text-indigo-700">
              Beranda
            </Link>
            <Link to="/events" className="hover:text-indigo-700">
              Daftar Event
            </Link>
          </div>
        </div>
        <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-400">
          © {new Date().getFullYear()} {APP_NAME}. Seluruh hak cipta dilindungi.
        </div>
      </div>
    </footer>
  );
}
