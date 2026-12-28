export type Status = "finished" | "reading" | "want";

export interface Book {
  id: string;
  title: string;
  author: string;
  cover?: string;
  pages?: number;
  status: Status;
  rating?: number; // 0-5
  finishedAt?: string; // YYYY-MM-DD
  startedAt?: string;
  note?: string;
  addedAt: number;
  sample?: boolean;
}
