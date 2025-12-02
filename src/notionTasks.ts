// src/notionTasks.ts
import { notion, TASK_DATA_SOURCE_ID } from "./notionClient";
import { Task, QueryParams } from "./types";

const PROP = {
  title: "タイトル",
  date: "日付・締め切り",
  status: "ステータス",
  category: "カテゴリー",
  priority: "優先度",
  memo: "メモ",
  notifyAt: "通知時間",
  repeat: "繰り返し",
  completedAt: "実績完了日時",
} as const;

// Task -> Notion properties（部分更新にも使う）
function toNotionProperties(task: Partial<Task>) {
  const props: any = {};

  if (task.title !== undefined) {
    props[PROP.title] = {
      title: [{ text: { content: task.title } }],
    };
  }

  if (task.date !== undefined) {
    props[PROP.date] = {
      date: task.date ? { start: task.date } : null,
    };
  }

  if (task.status !== undefined) {
    props[PROP.status] = {
      status: task.status ? { name: task.status } : null,
    };
  }

  // ★ カテゴリー: Notion側が multi_select なので multi_select で保存する
  if (task.category !== undefined) {
    props[PROP.category] = {
      multi_select: task.category
        ? [{ name: task.category }]
        : [],
    };
  }

  if (task.priority !== undefined) {
    props[PROP.priority] = {
      select: task.priority ? { name: task.priority } : null,
    };
  }

  if (task.memo !== undefined) {
    props[PROP.memo] = {
      rich_text: task.memo
        ? [{ text: { content: task.memo } }]
        : [],
    };
  }

  // ★ 通知時間: Notion側が select なので select で保存する
  if (task.notifyAt !== undefined) {
    props[PROP.notifyAt] = {
      select: task.notifyAt ? { name: task.notifyAt } : null,
    };
  }

  if (task.repeat !== undefined) {
    props[PROP.repeat] = {
      select: task.repeat ? { name: task.repeat } : null,
    };
  }

  if (task.completedAt !== undefined) {
    props[PROP.completedAt] = {
      date: task.completedAt ? { start: task.completedAt } : null,
    };
  }

  return props;
}

// 予定を作成
export async function createTask(task: Task) {
  const response = await notion.pages.create({
    parent: {
      // ★ database_id ではなく data_source_id（2025-09-03の仕様）
      type: "data_source_id",
      data_source_id: TASK_DATA_SOURCE_ID!,
    },
    properties: toNotionProperties(task),
  });

  return { id: response.id };
}

// 予定を更新
export async function updateTask(id: string, updates: Partial<Task>) {
  const props = toNotionProperties(updates);

  // 「ステータス=完了」で completedAt 未指定なら、現在時刻を自動で入れる
  if (updates.status === "完了" && updates.completedAt === undefined) {
    props[PROP.completedAt] = {
      date: { start: new Date().toISOString() },
    };
  }

  const response = await notion.pages.update({
    page_id: id,
    properties: props,
  });

  return { id: response.id };
}

// 予定を検索
export async function queryTasks(params: QueryParams) {
  const filters: any[] = [];

  // 日付範囲フィルタ
  if (params.dateFrom || params.dateTo) {
    const dateCond: any = {};
    if (params.dateFrom) dateCond.on_or_after = params.dateFrom;
    if (params.dateTo) dateCond.on_or_before = params.dateTo;

    filters.push({
      property: PROP.date,
      date: dateCond,
    });
  }

  // ステータス
  if (params.statusIn && params.statusIn.length > 0) {
    filters.push({
      or: params.statusIn.map((name) => ({
        property: PROP.status,
        status: { equals: name },
      })),
    });
  }

  // ★ カテゴリー: multi_select の contains でフィルタ
  if (params.categoryIn && params.categoryIn.length > 0) {
    filters.push({
      or: params.categoryIn.map((name) => ({
        property: PROP.category,
        multi_select: { contains: name },
      })),
    });
  }

  // 優先度（Select）
  if (params.priorityIn && params.priorityIn.length > 0) {
    filters.push({
      or: params.priorityIn.map((name) => ({
        property: PROP.priority,
        select: { equals: name },
      })),
    });
  }

  const filter =
    filters.length === 0
      ? undefined
      : filters.length === 1
      ? filters[0]
      : { and: filters };

  // ★ data_sources/{data_source_id}/query を叩く（2025-09-03仕様）
  const response = await notion.dataSources.query({
    data_source_id: TASK_DATA_SOURCE_ID!,
    filter,
    sorts: [
      {
        property: PROP.date,
        direction: "ascending",
      },
    ],
    page_size: params.limit ?? 50,
  });

  const tasks: Task[] = response.results
    .filter((page: any) => page.object === "page")
    .map((page: any) => {
      const p = page.properties;

      const title =
        p[PROP.title]?.title?.[0]?.plain_text ?? "";
      const memo =
        p[PROP.memo]?.rich_text?.[0]?.plain_text ?? "";

      const date = p[PROP.date]?.date?.start ?? null;
      const status = p[PROP.status]?.status?.name ?? null;

      // ★ multi_select から最初の1つだけ文字列として取り出す
      const category =
        p[PROP.category]?.multi_select?.[0]?.name ?? null;

      const priority = p[PROP.priority]?.select?.name ?? null;

      // ★ 通知時間: select から name を取り出す
      const notifyAt =
        p[PROP.notifyAt]?.select?.name ?? null;

      const repeat =
        p[PROP.repeat]?.select?.name ?? null;
      const completedAt =
        p[PROP.completedAt]?.date?.start ?? null;

      return {
        id: page.id,
        title,
        date,
        status,
        category,
        priority,
        memo,
        notifyAt,
        repeat,
        completedAt,
      } as Task;
    });

  // searchText が指定されていればタイトル/メモでローカルフィルタ
  const filtered =
    params.searchText && params.searchText.trim() !== ""
      ? tasks.filter((t) => {
          const q = params.searchText!;
          return (
            (t.title && t.title.includes(q)) ||
            (t.memo && t.memo.includes(q))
          );
        })
      : tasks;

  return { tasks: filtered };
}
