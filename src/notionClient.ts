// src/notionClient.ts
import { Client } from "@notionhq/client";
import dotenv from "dotenv";

dotenv.config();

export const notion = new Client({
  auth: process.env.NOTION_API_KEY,
  notionVersion: "2025-09-03", // ★ 新しいAPIバージョン
});

export const TASK_DATA_SOURCE_ID = process.env.NOTION_TASK_DATA_SOURCE_ID;

if (!TASK_DATA_SOURCE_ID) {
  throw new Error("NOTION_TASK_DATA_SOURCE_ID is not set in .env");
}
