export type Status = "pending" | "approved";
/** Urutan testimoni publik: terbaru, rating tertinggi, atau hanya yang berfoto (terbaru). */
export type Sort = "newest" | "rating" | "photo";

export interface EventItem {
  id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
  cover_url: string | null;
}

export interface Feedback {
  id: string;
  name: string;
  rating: number;
  message: string;
  photo_url: string | null;
  event_id: string | null;
  event_name: string | null;
  event_cover: string | null;
  event_other: string | null;
  event_detail: string | null;
  source: string | null;
  social_platform: string | null;
  social_handle: string | null;
  status: Status;
  created_at: string;
}

export interface Stats {
  total: number;
  average: number;
  perEvent: Record<string, number>;
}

export interface NewFeedback {
  name: string;
  rating: number;
  message: string;
  event_id: string | null;
  event_other: string | null;
  event_detail: string | null;
  source: string | null;
  social_platform: string | null;
  social_handle: string | null;
}

export interface Api {
  mode: "supabase" | "demo";
  // publik
  listApproved(opts: { eventId: string | null; sort: Sort; offset: number; limit: number }): Promise<{ items: Feedback[]; hasMore: boolean }>;
  stats(): Promise<Stats>;
  listEvents(): Promise<EventItem[]>;
  submitFeedback(input: NewFeedback, photo: Blob | null): Promise<void>;
  // admin
  getUserEmail(): Promise<string | null>;
  onAuthChange(cb: () => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  isAdmin(): Promise<boolean>;
  listByStatus(status: Status): Promise<Feedback[]>;
  setStatus(id: string, status: Status, eventId?: string | null): Promise<void>;
  deleteFeedback(f: Feedback): Promise<void>;
  createEvent(name: string): Promise<EventItem>;
  updateEvent(id: string, patch: Partial<Pick<EventItem, "name" | "is_active" | "sort_order">>): Promise<void>;
  deleteEvent(id: string): Promise<void>;
  /** Pasang/ganti cover (blob) atau hapus cover (null). */
  setEventCover(ev: EventItem, cover: Blob | null): Promise<void>;
}

export class UserError extends Error {}
