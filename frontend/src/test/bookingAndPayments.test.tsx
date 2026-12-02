import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminOrdersPage from '@/features/admin/pages/AdminOrdersPage';
import { TicketBookingPanel } from '@/features/events/components/TicketBookingPanel';
import { PaymentProofUploadForm } from '@/features/orders/components/PaymentProofUploadForm';
import { orderService } from '@/features/orders/services/orderService';
import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test/testUtils';
import type { EventItem, Order } from '@/types/api';

const futureEvent: EventItem = {
  id: 42,
  title: 'Community Tech Meetup',
  slug: 'community-tech-meetup-xyz123',
  description: 'Meetup bulanan komunitas teknologi lokal.',
  poster_url: null,
  venue_name: 'Creative Hub',
  address: 'Jl. Gatot Subroto No. 5',
  city: 'Denpasar',
  starts_at: '2027-10-10T09:00:00.000Z',
  ends_at: '2027-10-10T15:00:00.000Z',
  organizer_name: 'Bali Tech',
  organizer_contact: '081234567890',
  status: 'approved',
  is_published: true,
  ticket_types: [
    {
      id: 201,
      name: 'Reguler',
      description: 'Tiket umum',
      price: 50000,
      quota: 50,
      sold: 10,
      available: 40,
    },
    {
      id: 202,
      name: 'VIP',
      description: 'Front row + merchandise',
      price: 150000,
      quota: 10,
      sold: 2,
      available: 8,
    },
  ],
  created_at: '2026-12-01T08:00:00.000Z',
};

const pendingOrder: Order = {
  id: 99,
  order_code: 'EVT-20261202-ABCD1234',
  status: 'pending_verification',
  total_amount: 100000,
  payment_proof_url: 'http://127.0.0.1:8000/storage/payment-proofs/proof.jpg',
  payment_note: 'Transfer BCA a.n. Andi',
  admin_note: null,
  paid_at: null,
  expires_at: '2026-12-03T12:00:00.000Z',
  event: { id: 42, title: 'Community Tech Meetup', starts_at: futureEvent.starts_at },
  items: [
    {
      id: 1,
      order_id: 99,
      ticket_type_id: 201,
      ticket_name: 'Reguler',
      quantity: 2,
      unit_price: 50000,
      subtotal: 100000,
    },
  ],
  created_at: '2026-12-02T12:00:00.000Z',
};

describe('Ticket Selection, Order Creation, Payment Upload & Admin Verification', () => {
  beforeEach(() => {
    useAuthStore.getState().clearAuth();
    vi.restoreAllMocks();
  });

  it('allows ticket quantity selection, calculates total, and creates an order', async () => {
    const user = userEvent.setup();
    useAuthStore.getState().setAuth('user-token', {
      id: 5,
      name: 'Andi Wijaya',
      email: 'andi@komunitas.id',
      role: 'user',
    });

    const createOrderSpy = vi.spyOn(orderService, 'createOrder').mockResolvedValue({
      message: 'Pesanan dibuat.',
      data: { ...pendingOrder, status: 'pending_payment' },
    });

    renderWithProviders(<TicketBookingPanel event={futureEvent} />, {
      initialEntries: ['/events/community-tech-meetup-xyz123'],
    });

    const incReguler = screen.getByLabelText(/tambah jumlah reguler/i);
    await user.click(incReguler);
    await user.click(incReguler);

    expect(screen.getByTestId('ticket-qty-201')).toHaveTextContent('2');
    expect(screen.getByTestId('booking-total')).toHaveTextContent(/100\.000/);

    await user.click(screen.getByRole('button', { name: /pesan tiket sekarang/i }));
    expect(await screen.findByText(/konfirmasi pemesanan tiket/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /buat pesanan/i }));

    await waitFor(() => {
      expect(createOrderSpy).toHaveBeenCalledWith(42, [{ ticket_type_id: 201, quantity: 2 }]);
    });
  });

  it('validates and uploads manual payment proof file with payment note', async () => {
    const user = userEvent.setup();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-preview');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const uploadSpy = vi.spyOn(orderService, 'uploadPaymentProof').mockResolvedValue({
      message: 'Bukti pembayaran berhasil dikirim.',
      data: pendingOrder,
    });

    renderWithProviders(<PaymentProofUploadForm orderId={99} />);

    // Submitting without file displays error
    await user.click(screen.getByRole('button', { name: /kirim bukti pembayaran/i }));
    expect(await screen.findByText(/bukti pembayaran wajib diunggah/i)).toBeInTheDocument();
    expect(uploadSpy).not.toHaveBeenCalled();

    const fileInput = document.getElementById('payment_proof') as HTMLInputElement;
    const mockFile = new File(['fake-image-bytes'], 'bukti-transfer.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });

    await user.type(screen.getByLabelText(/catatan pembayaran/i), 'Transfer Mandiri a.n. Andi');
    await user.click(screen.getByRole('button', { name: /kirim bukti pembayaran/i }));

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(
        99,
        mockFile,
        'Transfer Mandiri a.n. Andi',
        expect.any(Function),
      );
    });
  });

  it('requires confirmation dialog before Admin verifies a payment', async () => {
    const user = userEvent.setup();
    vi.spyOn(orderService, 'getAdminOrders').mockResolvedValue({
      data: [pendingOrder],
      meta: { current_page: 1, last_page: 1, per_page: 20, total: 1, from: 1, to: 1 },
    });
    const verifySpy = vi.spyOn(orderService, 'verifyPayment').mockResolvedValue({
      message: 'Pembayaran berhasil diverifikasi.',
      data: { ...pendingOrder, status: 'paid' },
    });

    renderWithProviders(<AdminOrdersPage defaultStatus="pending_verification" />);

    expect(await screen.findByText('EVT-20261202-ABCD1234')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /setujui/i }));
    expect(await screen.findByText(/konfirmasi verifikasi pembayaran/i)).toBeInTheDocument();
    expect(verifySpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /ya, verifikasi pembayaran/i }));

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith(99);
    });
  });
});
