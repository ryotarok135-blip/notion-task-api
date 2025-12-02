// src/types.ts
export type TaskStatus =
  | "未着手"
  | "進行中"
  | "完了"
  | "保留"
  | "期限切れ"
  | "アーカイブ";

export type TaskPriority = "高" | "中" | "低";

export interface Task {
  id?: string;
  title: string;
  date?: string;               // ISO8601: "2025-12-03T15:00:00+09:00"
  status?: TaskStatus;
  category?: string;
  priority?: TaskPriority;
  memo?: string;
  notifyAt?: string | null;    // Text として扱う
  repeat?: string | null;      // "なし" / "毎週" など
  completedAt?: string | null; // 実績完了日時 (ISO8601)
}

export interface QueryParams {
  dateFrom?: string;
  dateTo?: string;
  statusIn?: string[];
  categoryIn?: string[];
  priorityIn?: string[];
  searchText?: string;
  limit?: number;
}
