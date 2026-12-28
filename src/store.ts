import { useEffect, useState } from "react";
import type { Book } from "./types";

const KEY = "kept.books.v1";
const GOAL_KEY = "kept.goals.v1";

const isbn = (n: string) => `https://covers.openlibrary.org/b/isbn/${n}-M.jpg`;

const SAMPLES: Omit<Book, "id" | "addedAt">[] = [
  { title: "Things Fall Apart", author: "Chinua Achebe", cover: isbn("9780385474542"), pages: 209, status: "want" },
  { title: "Atomic Habits", author: "James Clear", cover: isbn("9780735211292"), pages: 320, status: "want" },
  { title: "Purple Hibiscus", author: "Chimamanda Ngozi Adichie", cover: isbn("9781616202415"), pages: 307, status: "want" },
  { title: "The Alchemist", author: "Paulo Coelho", cover: isbn("9780062315007"), pages: 208, status: "want" },
  { title: "Educated", author: "Tara Westover", cover: isbn("9780399590504"), pages: 334, status: "want" },
  { title: "Sapiens", author: "Yuval Noah Harari", cover: isbn("9780062316097"), pages: 443, status: "want" },
  { title: "Project Hail Mary", author: "Andy Weir", cover: isbn("9780593135204"), pages: 476, status: "want" },
  { title: "Half of a Yellow Sun", author: "Chimamanda Ngozi Adichie", cover: isbn("9781400095209"), pages: 543, status: "want" },
  { title: "The Famished Road", author: "Ben Okri", cover: isbn("9780385425131"), pages: 500, status: "want" },
];

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function load(): Book[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed: Book[] = JSON.parse(raw);
      return parsed.map((b) =>
        b.sample
          ? { ...b, status: "want" as const, finishedAt: undefined, startedAt: undefined, rating: undefined, note: undefined }
          : b
      );
    }
  } catch { /* ignore */ }
  return SAMPLES.map((b, i) => ({ ...b, id: uid(), addedAt: Date.now() - i * 1000, sample: true }));
}

export function useBooks() {
  const [books, setBooks] = useState<Book[]>(load);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(books)); }, [books]);
  return [books, setBooks] as const;
}

export function useGoals() {
  const [goals, setGoals] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem(GOAL_KEY) || "{}"); } catch { return {}; }
  });
  useEffect(() => { localStorage.setItem(GOAL_KEY, JSON.stringify(goals)); }, [goals]);
  return [goals, setGoals] as const;
}

export const today = () => {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
};

export const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
