import { ArrowLeft, SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
        <SearchX className="h-7 w-7" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-wider text-indigo-700">404</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        Halaman yang Anda tuju mungkin telah dipindahkan, dihapus, atau alamat URL tidak sesuai.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link to="/">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Beranda
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/events">Jelajahi Event</Link>
        </Button>
      </div>
    </div>
  );
}
