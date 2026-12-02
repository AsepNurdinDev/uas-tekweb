import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { categoryService } from '@/features/categories/services/categoryService';
import { EventSubmissionForm } from '@/features/events/components/EventSubmissionForm';
import EventsPage from '@/features/events/pages/EventsPage';
import { eventService } from '@/features/events/services/eventService';
import { renderWithProviders } from '@/test/testUtils';
import type { Category, EventItem } from '@/types/api';

const mockCategories: Category[] = [
  { id: 1, name: 'Teknologi', slug: 'teknologi', description: 'Event IT', is_active: true },
  { id: 2, name: 'Desain', slug: 'desain', description: 'Event UI/UX', is_active: true },
];

const mockEvent: EventItem = {
  id: 10,
  title: 'React & TypeScript Summit',
  slug: 'react-typescript-summit-abc123',
  description: 'Konferensi pengembang web komunitas terbesar tahun ini.',
  poster_url: null,
  venue_name: 'Balai Pertemuan',
  address: 'Jl. Merdeka No. 10',
  city: 'Denpasar',
  starts_at: '2027-05-20T09:00:00.000Z',
  ends_at: '2027-05-20T17:00:00.000Z',
  organizer_name: 'Dev Community',
  organizer_contact: '08123456789',
  status: 'approved',
  category: mockCategories[0],
  ticket_types: [
    {
      id: 101,
      name: 'Reguler',
      description: 'Akses penuh',
      price: 75000,
      quota: 100,
      sold: 20,
      available: 80,
    },
  ],
  created_at: '2026-12-01T10:00:00.000Z',
};

describe('Event Filtering and Event Submission', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('filters events by search keyword and category via API query params', async () => {
    const user = userEvent.setup();
    vi.spyOn(categoryService, 'getPublicCategories').mockResolvedValue(mockCategories);
    const eventsSpy = vi.spyOn(eventService, 'getPublicEvents').mockResolvedValue({
      data: [mockEvent],
      meta: { current_page: 1, last_page: 1, per_page: 12, total: 1, from: 1, to: 1 },
    });

    renderWithProviders(<EventsPage />, { initialEntries: ['/events'] });

    expect(await screen.findByText('React & TypeScript Summit')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/filter kategori/i), '1');

    await waitFor(() => {
      expect(eventsSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ category_id: '1' }),
        expect.anything(),
      );
    });

    await user.type(screen.getByLabelText(/kata kunci pencarian/i), 'React');
    await user.click(screen.getByRole('button', { name: /terapkan filter/i }));

    await waitFor(() => {
      expect(eventsSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'React', category_id: '1' }),
        expect.anything(),
      );
    });
  });

  it('validates and submits event creation form with dynamic ticket types', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    renderWithProviders(
      <EventSubmissionForm
        categories={mockCategories}
        submitLabel="Kirim Pengajuan Event"
        isSubmitting={false}
        onSubmit={onSubmit}
      />,
    );

    // Submit empty should trigger validation errors
    await user.click(screen.getByRole('button', { name: /kirim pengajuan event/i }));
    expect(await screen.findByText(/judul event minimal 3 karakter/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    // Fill valid fields
    await user.type(screen.getByLabelText(/judul event/i), 'Workshop Laravel & React');
    await user.selectOptions(screen.getByLabelText(/kategori/i), '1');
    await user.type(screen.getByLabelText(/^kota/i), 'Singaraja');
    await user.type(
      screen.getByLabelText(/deskripsi lengkap event/i),
      'Pelatihan pengembangan aplikasi web modern berbasis komunitas selama satu hari penuh.',
    );
    await user.type(screen.getByLabelText(/tanggal & jam mulai/i), '2027-08-15T09:00');
    await user.type(screen.getByLabelText(/tanggal & jam selesai/i), '2027-08-15T16:00');
    await user.type(screen.getByLabelText(/nama tempat \/ venue/i), 'Gedung Seminar');
    await user.type(screen.getByLabelText(/alamat lengkap/i), 'Jl. Udayana No. 11, Singaraja');
    await user.type(screen.getByLabelText(/nama penyelenggara/i), 'HMJ TI Undiksha');

    // Add a second ticket type
    await user.click(screen.getByRole('button', { name: /tambah tiket/i }));
    const ticketNameInputs = screen.getAllByPlaceholderText(/early bird/i);
    expect(ticketNameInputs).toHaveLength(2);
    await user.type(ticketNameInputs[1], 'VIP Pass');

    await user.click(screen.getByRole('button', { name: /kirim pengajuan event/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      category_id: 1,
      title: 'Workshop Laravel & React',
      city: 'Singaraja',
      organizer_name: 'HMJ TI Undiksha',
    });
    expect(onSubmit.mock.calls[0][0].ticket_types).toHaveLength(2);
  });
});
