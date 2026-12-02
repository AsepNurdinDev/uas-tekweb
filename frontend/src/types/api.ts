export type UserRole = 'user' | 'admin';

export type EventStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed';

export type OrderStatus =
  | 'pending_payment'
  | 'pending_verification'
  | 'paid'
  | 'rejected'
  | 'cancelled'
  | 'expired'
  | 'refunded';

export type TicketStatus = 'valid' | 'used' | 'cancelled' | string;

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active?: boolean;
  email_verified_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface TicketType {
  id: number;
  event_id?: number;
  name: string;
  description: string | null;
  price: number;
  quota: number;
  sold: number;
  available: number;
}

export interface EventItem {
  id: number;
  title: string;
  slug: string;
  description: string;
  poster_url: string | null;
  poster_path?: string | null;
  venue_name: string;
  address: string;
  city: string;
  starts_at: string;
  ends_at: string;
  organizer_name: string;
  organizer_contact: string | null;
  status: EventStatus;
  is_published?: boolean;
  admin_note?: string | null;
  category_id?: number;
  category?: Category;
  ticket_types?: TicketType[];
  user?: User;
  created_at: string;
}

export interface OrderEventSummary {
  id: number;
  title: string;
  starts_at: string | null;
}

export interface OrderItem {
  id: number;
  order_id: number;
  ticket_type_id: number;
  ticket_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface OrderTicketSummary {
  id: number;
  order_id: number;
  user_id: number;
  event_id: number;
  ticket_type_id: number;
  ticket_code: string;
  status: TicketStatus;
  created_at?: string;
  updated_at?: string;
}

export interface Order {
  id: number;
  order_code: string;
  status: OrderStatus;
  total_amount: number;
  payment_proof_url: string | null;
  payment_note: string | null;
  admin_note: string | null;
  paid_at: string | null;
  expires_at: string | null;
  event?: OrderEventSummary;
  user?: User;
  items?: OrderItem[];
  tickets?: OrderTicketSummary[];
  created_at: string;
}

export interface Ticket {
  id: number;
  order_id: number;
  user_id: number;
  event_id: number;
  ticket_type_id: number;
  ticket_code: string;
  status: TicketStatus;
  qr_code_url?: string | null;
  created_at?: string;
  updated_at?: string;
  event?: {
    id: number;
    title: string;
    slug?: string;
    poster_path?: string | null;
    poster_url?: string | null;
    venue_name: string;
    address: string;
    city: string;
    starts_at: string;
    ends_at: string;
    organizer_name: string;
  };
  ticket_type?: {
    id: number;
    name: string;
    description: string | null;
    price: number;
  };
  order?: {
    id: number;
    order_code: string;
    status: OrderStatus;
    total_amount: number;
    paid_at: string | null;
  };
}

export interface AdminDashboardStats {
  total_users: number;
  total_events: number;
  pending_event_submissions: number;
  published_events: number;
  total_orders: number;
  pending_payment_orders: number;
  pending_verification_orders: number;
  paid_orders: number;
  paid_revenue: number;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface LaravelResourcePaginated<T> {
  data: T[];
  meta?: PaginationMeta;
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
  from?: number | null;
  to?: number | null;
}

export interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string[]>;
}
