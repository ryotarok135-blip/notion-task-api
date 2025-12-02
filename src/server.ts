// src/server.ts
import express from "express";
import dotenv from "dotenv";
import { createTask, updateTask, queryTasks } from "./notionTasks";
import { Task, QueryParams } from "./types";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// ヘルスチェック
app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

// 予定作成: POST /tasks
app.post("/tasks", async (req, res) => {
  try {
    // ボディがない場合に備えて保険をかける
    const body = (req.body || {}) as Partial<Task>;
    const title = body.title;

    if (!title) {
      return res
        .status(400)
        .json({ ok: false, error: "title is required in request body" });
    }

    const task: Task = {
      title,
      date: body.date,
      status: body.status,
      category: body.category,
      priority: body.priority,
      memo: body.memo,
      notifyAt: body.notifyAt ?? null,
      repeat: body.repeat ?? null,
      completedAt: body.completedAt ?? null,
    };

    const result = await createTask(task);
    res.status(201).json({ ok: true, id: result.id });
  } catch (err: any) {
    console.error(err);
    res
      .status(500)
      .json({ ok: false, error: err?.message ?? "internal error" });
  }
});

// 予定更新: PATCH /tasks/:id
app.patch("/tasks/:id", async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) {
      return res.status(400).json({ ok: false, error: "id is required" });
    }

    const updates = (req.body || {}) as Partial<Task>;

    const result = await updateTask(id, updates);
    res.json({ ok: true, id: result.id });
  } catch (err: any) {
    console.error(err);
    res
      .status(500)
      .json({ ok: false, error: err?.message ?? "internal error" });
  }
});

// 予定検索: POST /tasks/query
app.post("/tasks/query", async (req, res) => {
  try {
    const params = (req.body || {}) as QueryParams;
    const result = await queryTasks(params);
    res.json({ ok: true, tasks: result.tasks });
  } catch (err: any) {
    console.error(err);
    res
      .status(500)
      .json({ ok: false, error: err?.message ?? "internal error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
