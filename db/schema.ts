import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const analyticsEvents = sqliteTable("analytics_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: text("session_id").notNull(),
  event: text("event").notNull(),
  path: text("path").notNull(),
  data: text("data").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const leads = sqliteTable("leads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(), business: text("business").notNull(), email: text("email").notNull(),
  phone: text("phone"), message: text("message").notNull(), channel: text("channel").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});
