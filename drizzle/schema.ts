import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  username: varchar("username", { length: 32 }).unique(),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  avatarUrl: text("avatarUrl"),
  bio: text("bio"),
  website: varchar("website", { length: 255 }),
  isPrivate: boolean("isPrivate").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const posts = mysqlTable("posts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  imageUrl: text("imageUrl").notNull(),
  imageKey: text("imageKey"),
  caption: text("caption"),
  filter: varchar("filter", { length: 32 }).default("none"),
  likesCount: int("likesCount").default(0).notNull(),
  commentsCount: int("commentsCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (t) => [
  index("posts_userId_idx").on(t.userId),
  index("posts_createdAt_idx").on(t.createdAt),
]);

export type Post = typeof posts.$inferSelect;
export type InsertPost = typeof posts.$inferInsert;

export const likes = mysqlTable("likes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  postId: int("postId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("likes_userId_postId_idx").on(t.userId, t.postId),
  index("likes_postId_idx").on(t.postId),
]);

export type Like = typeof likes.$inferSelect;

export const comments = mysqlTable("comments", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  postId: int("postId").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [
  index("comments_postId_idx").on(t.postId),
  index("comments_userId_idx").on(t.userId),
]);

export type Comment = typeof comments.$inferSelect;

export const follows = mysqlTable("follows", {
  id: int("id").autoincrement().primaryKey(),
  followerId: int("followerId").notNull(),
  followingId: int("followingId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("follows_follower_following_idx").on(t.followerId, t.followingId),
  index("follows_followingId_idx").on(t.followingId),
]);

export type Follow = typeof follows.$inferSelect;

export const stories = mysqlTable("stories", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  imageUrl: text("imageUrl").notNull(),
  imageKey: text("imageKey"),
  caption: text("caption"),
  viewsCount: int("viewsCount").default(0).notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [
  index("stories_userId_idx").on(t.userId),
  index("stories_expiresAt_idx").on(t.expiresAt),
]);

export type Story = typeof stories.$inferSelect;

export const storyViews = mysqlTable("story_views", {
  id: int("id").autoincrement().primaryKey(),
  storyId: int("storyId").notNull(),
  userId: int("userId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("story_views_storyId_userId_idx").on(t.storyId, t.userId),
]);

export type StoryView = typeof storyViews.$inferSelect;

export const conversations = mysqlTable("conversations", {
  id: int("id").autoincrement().primaryKey(),
  user1Id: int("user1Id").notNull(),
  user2Id: int("user2Id").notNull(),
  lastMessageAt: timestamp("lastMessageAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("conversations_user1_user2_idx").on(t.user1Id, t.user2Id),
  index("conversations_user1Id_idx").on(t.user1Id),
  index("conversations_user2Id_idx").on(t.user2Id),
]);

export type Conversation = typeof conversations.$inferSelect;

export const messages = mysqlTable("messages", {
  id: int("id").autoincrement().primaryKey(),
  conversationId: int("conversationId").notNull(),
  senderId: int("senderId").notNull(),
  content: text("content").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [
  index("messages_conversationId_idx").on(t.conversationId),
  index("messages_senderId_idx").on(t.senderId),
]);

export type Message = typeof messages.$inferSelect;

export const hashtags = mysqlTable("hashtags", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  postsCount: int("postsCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Hashtag = typeof hashtags.$inferSelect;

export const postHashtags = mysqlTable("post_hashtags", {
  id: int("id").autoincrement().primaryKey(),
  postId: int("postId").notNull(),
  hashtagId: int("hashtagId").notNull(),
}, (t) => [
  uniqueIndex("post_hashtags_postId_hashtagId_idx").on(t.postId, t.hashtagId),
  index("post_hashtags_hashtagId_idx").on(t.hashtagId),
]);

export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  actorId: int("actorId").notNull(),
  type: mysqlEnum("type", ["like", "comment", "follow", "mention"]).notNull(),
  postId: int("postId"),
  commentId: int("commentId"),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [
  index("notifications_userId_idx").on(t.userId),
  index("notifications_createdAt_idx").on(t.createdAt),
]);

export type Notification = typeof notifications.$inferSelect;
