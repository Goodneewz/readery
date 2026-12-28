import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Book } from "../types";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isCloudConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isCloudConfigured
  ? createClient(url!, anonKey!)
  : null;

interface DbBook {
  id: string;
  user_id: string;
  title: string;
  author: string;
  cover: string | null;
  pages: number | null;
  status: Book["status"];
  rating: number | null;
  finished_at: string | null;
  started_at: string | null;
  note: string | null;
  added_at: number;
  sample: boolean | null;
}

const toDb = (b: Book, userId: string): DbBook => ({
  id: b.id,
  user_id: userId,
  title: b.title,
  author: b.author,
  cover: b.cover ?? null,
  pages: b.pages ?? null,
  status: b.status,
  rating: b.rating ?? null,
  finished_at: b.finishedAt ?? null,
  started_at: b.startedAt ?? null,
  note: b.note ?? null,
  added_at: b.addedAt,
  sample: b.sample ?? false,
});

const fromDb = (r: DbBook): Book => ({
  id: r.id,
  title: r.title,
  author: r.author,
  cover: r.cover ?? undefined,
  pages: r.pages ?? undefined,
  status: r.status,
  rating: r.rating ?? undefined,
  finishedAt: r.finished_at ?? undefined,
  startedAt: r.started_at ?? undefined,
  note: r.note ?? undefined,
  addedAt: Number(r.added_at),
  sample: r.sample ?? false,
});

export async function fetchCloudState(userId: string) {
  if (!supabase) return null;
  const [booksRes, goalsRes] = await Promise.all([
    supabase.from("books").select("*").eq("user_id", userId),
    supabase.from("goals").select("*").eq("user_id", userId),
  ]);
  if (booksRes.error) throw booksRes.error;
  if (goalsRes.error) throw goalsRes.error;

  const books = (booksRes.data as DbBook[]).map(fromDb);
  const goals: Record<string, number> = {};
  for (const row of goalsRes.data as { year: string; target: number }[]) {
    goals[row.year] = row.target;
  }
  return { books, goals };
}

export async function pushBook(userId: string, book: Book) {
  if (!supabase) return;
  const { error } = await supabase.from("books").upsert(toDb(book, userId));
  if (error) throw error;
}

export async function pushAllBooks(userId: string, books: Book[]) {
  if (!supabase || books.length === 0) return;
  const { error } = await supabase.from("books").upsert(books.map((b) => toDb(b, userId)));
  if (error) throw error;
}

export async function deleteCloudBook(userId: string, bookId: string) {
  if (!supabase) return;
  const { error } = await supabase.from("books").delete().eq("user_id", userId).eq("id", bookId);
  if (error) throw error;
}

export async function clearCloudBooks(userId: string) {
  if (!supabase) return;
  const { error } = await supabase.from("books").delete().eq("user_id", userId);
  if (error) throw error;
}

export async function pushGoal(userId: string, year: string, target: number) {
  if (!supabase) return;
  const { error } = await supabase.from("goals").upsert({ user_id: userId, year, target });
  if (error) throw error;
}

export async function pushAllGoals(userId: string, goals: Record<string, number>) {
  if (!supabase) return;
  const rows = Object.entries(goals).map(([year, target]) => ({ user_id: userId, year, target }));
  if (rows.length === 0) return;
  const { error } = await supabase.from("goals").upsert(rows);
  if (error) throw error;
}
