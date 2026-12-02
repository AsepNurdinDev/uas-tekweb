import AdminOrdersPage from '@/features/admin/pages/AdminOrdersPage';

export default function AdminPaymentsPage() {
  return (
    <AdminOrdersPage
      defaultStatus="pending_verification"
      title="Verifikasi Pembayaran"
      description="Periksa bukti transfer bank manual dari pembeli dan verifikasi agar tiket digital diterbitkan."
    />
  );
}
