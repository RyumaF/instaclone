import { and, desc, eq, gt, inArray, like, ne, notInArray, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  Comment,
  Conversation,
  Follow,
  Hashtag,
  InsertUser,
  Like,
  Message,
  Notification,
  Post,
  Story,
  User,
  comments,
  conversations,
  follows,
  hashtags,
  likes,
  messages,
  notifications,
  postHashtags,
  posts,
  stories,
  storyViews,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    const value = user[field];
    if (value === undefined) continue;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  }

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }

  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string): Promise<User | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getUserById(id: number): Promise<User | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0];
}

export async function getUserByUsername(username: string): Promise<User | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
  return result[0];
}

export async function updateUserProfile(
  userId: number,
  data: { username?: string; bio?: string; avatarUrl?: string; website?: string; name?: string }
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ ...data, updatedAt: new Date() }).where(eq(users.id, userId));
}

// ─── Posts ───────────────────────────────────────────────────────────────────

export async function createPost(data: {
  userId: number;
  imageUrl: string;
  imageKey?: string;
  caption?: string;
  filter?: string;
}): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [result] = await db.insert(posts).values(data);
  return (result as any).insertId;
}

export async function getPostById(postId: number, viewerId?: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
  if (!result[0]) return null;
  const post = result[0];
  const author = await getUserById(post.userId);
  let isLiked = false;
  if (viewerId) {
    const likeRow = await db
      .select()
      .from(likes)
      .where(and(eq(likes.postId, postId), eq(likes.userId, viewerId)))
      .limit(1);
    isLiked = likeRow.length > 0;
  }
  return { ...post, author, isLiked };
}

export async function getFeedPosts(userId: number, cursor?: number, limit = 12) {
  const db = await getDb();
  if (!db) return [];

  const followingRows = await db
    .select({ followingId: follows.followingId })
    .from(follows)
    .where(eq(follows.followerId, userId));
  const followingIds = followingRows.map((r) => r.followingId);
  followingIds.push(userId);

  const conditions = cursor
    ? and(inArray(posts.userId, followingIds), gt(posts.id, 0), sql`${posts.id} < ${cursor}`)
    : and(inArray(posts.userId, followingIds));

  const rows = await db
    .select()
    .from(posts)
    .where(conditions)
    .orderBy(desc(posts.createdAt))
    .limit(limit);

  return enrichPosts(rows, userId);
}

export async function getUserPosts(targetUserId: number, viewerId?: number, cursor?: number, limit = 12) {
  const db = await getDb();
  if (!db) return [];

  const conditions = cursor
    ? and(eq(posts.userId, targetUserId), sql`${posts.id} < ${cursor}`)
    : eq(posts.userId, targetUserId);

  const rows = await db.select().from(posts).where(conditions).orderBy(desc(posts.createdAt)).limit(limit);
  return enrichPosts(rows, viewerId);
}

export async function deletePost(postId: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(posts).where(and(eq(posts.id, postId), eq(posts.userId, userId)));
}

async function enrichPosts(rows: Post[], viewerId?: number) {
  if (rows.length === 0) return [];
  const db = await getDb();
  if (!db) return [];

  const userIds = Array.from(new Set(rows.map((r) => r.userId)));
  const authorRows = await db.select().from(users).where(inArray(users.id, userIds));
  const authorMap = new Map(authorRows.map((u) => [u.id, u]));

  let likedSet = new Set<number>();
  if (viewerId) {
    const postIds = rows.map((r) => r.id);
    const likeRows = await db
      .select()
      .from(likes)
      .where(and(inArray(likes.postId, postIds), eq(likes.userId, viewerId)));
    likedSet = new Set(likeRows.map((l) => l.postId));
  }

  return rows.map((p) => ({
    ...p,
    author: authorMap.get(p.userId),
    isLiked: likedSet.has(p.id),
  }));
}

export async function getExplorePosts(userId: number, cursor?: number, limit = 24) {
  const db = await getDb();
  if (!db) return [];

  const followingRows = await db
    .select({ followingId: follows.followingId })
    .from(follows)
    .where(eq(follows.followerId, userId));
  const followingIds = followingRows.map((r) => r.followingId);
  followingIds.push(userId);

  const conditions = cursor
    ? and(notInArray(posts.userId, followingIds), sql`${posts.id} < ${cursor}`)
    : notInArray(posts.userId, followingIds);

  const rows = await db
    .select()
    .from(posts)
    .where(conditions)
    .orderBy(desc(posts.likesCount), desc(posts.createdAt))
    .limit(limit);

  return enrichPosts(rows, userId);
}

// ─── Likes ───────────────────────────────────────────────────────────────────

export async function toggleLike(userId: number, postId: number): Promise<{ liked: boolean; count: number }> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  const existing = await db
    .select()
    .from(likes)
    .where(and(eq(likes.userId, userId), eq(likes.postId, postId)))
    .limit(1);

  if (existing.length > 0) {
    await db.delete(likes).where(and(eq(likes.userId, userId), eq(likes.postId, postId)));
    await db.update(posts).set({ likesCount: sql`${posts.likesCount} - 1` }).where(eq(posts.id, postId));
    const updated = await db.select({ likesCount: posts.likesCount }).from(posts).where(eq(posts.id, postId)).limit(1);
    return { liked: false, count: updated[0]?.likesCount ?? 0 };
  } else {
    await db.insert(likes).values({ userId, postId });
    await db.update(posts).set({ likesCount: sql`${posts.likesCount} + 1` }).where(eq(posts.id, postId));
    const updated = await db.select({ likesCount: posts.likesCount }).from(posts).where(eq(posts.id, postId)).limit(1);
    return { liked: true, count: updated[0]?.likesCount ?? 0 };
  }
}

// ─── Comments ────────────────────────────────────────────────────────────────

export async function addComment(userId: number, postId: number, content: string): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [result] = await db.insert(comments).values({ userId, postId, content });
  await db.update(posts).set({ commentsCount: sql`${posts.commentsCount} + 1` }).where(eq(posts.id, postId));
  return (result as any).insertId;
}

export async function getComments(postId: number, limit = 20) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(comments)
    .where(eq(comments.postId, postId))
    .orderBy(desc(comments.createdAt))
    .limit(limit);

  if (rows.length === 0) return [];
  const userIds = Array.from(new Set(rows.map((r) => r.userId)));
  const authorRows = await db.select().from(users).where(inArray(users.id, userIds));
  const authorMap = new Map(authorRows.map((u) => [u.id, u]));
  return rows.map((c) => ({ ...c, author: authorMap.get(c.userId) }));
}

export async function deleteComment(commentId: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const row = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1);
  if (row[0]) {
    await db.delete(comments).where(and(eq(comments.id, commentId), eq(comments.userId, userId)));
    await db.update(posts).set({ commentsCount: sql`${posts.commentsCount} - 1` }).where(eq(posts.id, row[0].postId));
  }
}

// ─── Follows ─────────────────────────────────────────────────────────────────

export async function toggleFollow(followerId: number, followingId: number): Promise<{ following: boolean }> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  const existing = await db
    .select()
    .from(follows)
    .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)))
    .limit(1);

  if (existing.length > 0) {
    await db.delete(follows).where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));
    return { following: false };
  } else {
    await db.insert(follows).values({ followerId, followingId });
    return { following: true };
  }
}

export async function getFollowStats(userId: number, viewerId?: number) {
  const db = await getDb();
  if (!db) return { followersCount: 0, followingCount: 0, isFollowing: false };

  const [followersResult, followingResult] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(follows).where(eq(follows.followingId, userId)),
    db.select({ count: sql<number>`count(*)` }).from(follows).where(eq(follows.followerId, userId)),
  ]);

  let isFollowing = false;
  if (viewerId && viewerId !== userId) {
    const row = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, viewerId), eq(follows.followingId, userId)))
      .limit(1);
    isFollowing = row.length > 0;
  }

  return {
    followersCount: Number(followersResult[0]?.count ?? 0),
    followingCount: Number(followingResult[0]?.count ?? 0),
    isFollowing,
  };
}

export async function getFollowers(userId: number, viewerId?: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({ followerId: follows.followerId })
    .from(follows)
    .where(eq(follows.followingId, userId));
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.followerId);
  const userRows = await db.select().from(users).where(inArray(users.id, ids));
  return enrichUsersWithFollow(userRows, viewerId);
}

export async function getFollowing(userId: number, viewerId?: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({ followingId: follows.followingId })
    .from(follows)
    .where(eq(follows.followerId, userId));
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.followingId);
  const userRows = await db.select().from(users).where(inArray(users.id, ids));
  return enrichUsersWithFollow(userRows, viewerId);
}

async function enrichUsersWithFollow(userRows: User[], viewerId?: number) {
  if (!viewerId || userRows.length === 0) return userRows.map((u) => ({ ...u, isFollowing: false }));
  const db = await getDb();
  if (!db) return userRows.map((u) => ({ ...u, isFollowing: false }));
  const ids = userRows.map((u) => u.id);
  const followRows = await db
    .select()
    .from(follows)
    .where(and(eq(follows.followerId, viewerId), inArray(follows.followingId, ids)));
  const followingSet = new Set(followRows.map((f) => f.followingId));
  return userRows.map((u) => ({ ...u, isFollowing: followingSet.has(u.id) }));
}

// ─── Stories ─────────────────────────────────────────────────────────────────

export async function createStory(data: {
  userId: number;
  imageUrl: string;
  imageKey?: string;
  caption?: string;
}): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const [result] = await db.insert(stories).values({ ...data, expiresAt });
  return (result as any).insertId;
}

export async function getActiveStoriesForFeed(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const followingRows = await db
    .select({ followingId: follows.followingId })
    .from(follows)
    .where(eq(follows.followerId, userId));
  const followingIds = followingRows.map((r) => r.followingId);
  followingIds.push(userId);

  const now = new Date();
  const activeStories = await db
    .select()
    .from(stories)
    .where(and(inArray(stories.userId, followingIds), gt(stories.expiresAt, now)))
    .orderBy(desc(stories.createdAt));

  if (activeStories.length === 0) return [];

  const userIds = Array.from(new Set(activeStories.map((s) => s.userId)));
  const authorRows = await db.select().from(users).where(inArray(users.id, userIds));
  const authorMap = new Map(authorRows.map((u) => [u.id, u]));

  const viewedRows = await db
    .select({ storyId: storyViews.storyId })
    .from(storyViews)
    .where(
      and(
        eq(storyViews.userId, userId),
        inArray(
          storyViews.storyId,
          activeStories.map((s) => s.id)
        )
      )
    );
  const viewedSet = new Set(viewedRows.map((v) => v.storyId));

  // Group by user
  const userStoriesMap = new Map<number, { user: User; stories: Story[]; hasUnviewed: boolean }>();
  for (const story of activeStories) {
    const author = authorMap.get(story.userId);
    if (!author) continue;
    if (!userStoriesMap.has(story.userId)) {
      userStoriesMap.set(story.userId, { user: author, stories: [], hasUnviewed: false });
    }
    const entry = userStoriesMap.get(story.userId)!;
    entry.stories.push(story);
    if (!viewedSet.has(story.id)) entry.hasUnviewed = true;
  }

  return Array.from(userStoriesMap.values());
}

export async function markStoryViewed(storyId: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(storyViews).values({ storyId, userId });
    await db.update(stories).set({ viewsCount: sql`${stories.viewsCount} + 1` }).where(eq(stories.id, storyId));
  } catch {
    // Already viewed
  }
}

// ─── Conversations & Messages ─────────────────────────────────────────────────

export async function getOrCreateConversation(user1Id: number, user2Id: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  const [a, b] = user1Id < user2Id ? [user1Id, user2Id] : [user2Id, user1Id];

  const existing = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.user1Id, a), eq(conversations.user2Id, b)))
    .limit(1);

  if (existing[0]) return existing[0].id;

  const [result] = await db.insert(conversations).values({ user1Id: a, user2Id: b });
  return (result as any).insertId;
}

export async function getUserConversations(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const rows = await db
    .select()
    .from(conversations)
    .where(or(eq(conversations.user1Id, userId), eq(conversations.user2Id, userId)))
    .orderBy(desc(conversations.lastMessageAt));

  if (rows.length === 0) return [];

  const otherIds = rows.map((c) => (c.user1Id === userId ? c.user2Id : c.user1Id));
  const otherUsers = await db.select().from(users).where(inArray(users.id, otherIds));
  const userMap = new Map(otherUsers.map((u) => [u.id, u]));

  const convIds = rows.map((c) => c.id);
  const lastMessages = await db
    .select()
    .from(messages)
    .where(inArray(messages.conversationId, convIds))
    .orderBy(desc(messages.createdAt));

  const lastMsgMap = new Map<number, Message>();
  for (const msg of lastMessages) {
    if (!lastMsgMap.has(msg.conversationId)) lastMsgMap.set(msg.conversationId, msg);
  }

  const unreadCounts = await db
    .select({
      conversationId: messages.conversationId,
      count: sql<number>`count(*)`,
    })
    .from(messages)
    .where(and(inArray(messages.conversationId, convIds), eq(messages.isRead, false), ne(messages.senderId, userId)))
    .groupBy(messages.conversationId);
  const unreadMap = new Map(unreadCounts.map((r) => [r.conversationId, Number(r.count)]));

  return rows.map((c) => ({
    ...c,
    otherUser: userMap.get(c.user1Id === userId ? c.user2Id : c.user1Id),
    lastMessage: lastMsgMap.get(c.id),
    unreadCount: unreadMap.get(c.id) ?? 0,
  }));
}

export async function getMessages(conversationId: number, userId: number, cursor?: number, limit = 30) {
  const db = await getDb();
  if (!db) return [];

  const conv = await db.select().from(conversations).where(eq(conversations.id, conversationId)).limit(1);
  if (!conv[0] || (conv[0].user1Id !== userId && conv[0].user2Id !== userId)) return [];

  const conditions = cursor
    ? and(eq(messages.conversationId, conversationId), sql`${messages.id} < ${cursor}`)
    : eq(messages.conversationId, conversationId);

  const rows = await db.select().from(messages).where(conditions).orderBy(desc(messages.createdAt)).limit(limit);

  await db
    .update(messages)
    .set({ isRead: true })
    .where(and(eq(messages.conversationId, conversationId), ne(messages.senderId, userId)));

  return rows.reverse();
}

export async function sendMessage(conversationId: number, senderId: number, content: string): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [result] = await db.insert(messages).values({ conversationId, senderId, content });
  await db
    .update(conversations)
    .set({ lastMessageAt: new Date() })
    .where(eq(conversations.id, conversationId));
  return (result as any).insertId;
}

// ─── Search ───────────────────────────────────────────────────────────────────

export async function searchUsers(query: string, viewerId?: number, limit = 20) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(users)
    .where(or(like(users.username, `%${query}%`), like(users.name, `%${query}%`)))
    .limit(limit);
  return enrichUsersWithFollow(rows, viewerId);
}

export async function searchHashtags(query: string, limit = 10) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(hashtags).where(like(hashtags.name, `%${query}%`)).limit(limit);
}

export async function getPostsByHashtag(tag: string, viewerId?: number, cursor?: number, limit = 24) {
  const db = await getDb();
  if (!db) return [];

  const hashtagRow = await db.select().from(hashtags).where(eq(hashtags.name, tag.toLowerCase())).limit(1);
  if (!hashtagRow[0]) return [];

  const phRows = await db
    .select({ postId: postHashtags.postId })
    .from(postHashtags)
    .where(eq(postHashtags.hashtagId, hashtagRow[0].id));
  if (phRows.length === 0) return [];

  const postIds = phRows.map((r) => r.postId);
  const conditions = cursor
    ? and(inArray(posts.id, postIds), sql`${posts.id} < ${cursor}`)
    : inArray(posts.id, postIds);

  const rows = await db.select().from(posts).where(conditions).orderBy(desc(posts.createdAt)).limit(limit);
  return enrichPosts(rows, viewerId);
}

// ─── Notifications ────────────────────────────────────────────────────────────

export async function createNotification(data: {
  userId: number;
  actorId: number;
  type: "like" | "comment" | "follow" | "mention";
  postId?: number;
  commentId?: number;
}): Promise<void> {
  if (data.userId === data.actorId) return;
  const db = await getDb();
  if (!db) return;
  await db.insert(notifications).values(data);
}

export async function getNotifications(userId: number, limit = 30) {
  const db = await getDb();
  if (!db) return [];

  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);

  if (rows.length === 0) return [];

  const actorIds = Array.from(new Set(rows.map((r) => r.actorId)));
  const actorRows = await db.select().from(users).where(inArray(users.id, actorIds));
  const actorMap = new Map(actorRows.map((u) => [u.id, u]));

  await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, userId));

  return rows.map((n) => ({ ...n, actor: actorMap.get(n.actorId) }));
}

export async function getUnreadNotificationsCount(userId: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  return Number(result[0]?.count ?? 0);
}

// ─── Suggested Users ──────────────────────────────────────────────────────────

export async function getSuggestedUsers(userId: number, limit = 6) {
  const db = await getDb();
  if (!db) return [];

  const followingRows = await db
    .select({ followingId: follows.followingId })
    .from(follows)
    .where(eq(follows.followerId, userId));
  const followingIds = followingRows.map((r) => r.followingId);
  followingIds.push(userId);

  const rows = await db
    .select()
    .from(users)
    .where(notInArray(users.id, followingIds))
    .limit(limit);

  return rows.map((u) => ({ ...u, isFollowing: false }));
}

// ─── Hashtag extraction ───────────────────────────────────────────────────────

export async function processHashtags(postId: number, caption: string): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const tagMatches = caption.match(/#(\w+)/g);
  if (!tagMatches) return;

  const tagNames = Array.from(new Set(tagMatches.map((t) => t.slice(1).toLowerCase())));

  for (const name of tagNames) {
    let hashtagId: number;
    const existing = await db.select().from(hashtags).where(eq(hashtags.name, name)).limit(1);
    if (existing[0]) {
      hashtagId = existing[0].id;
      await db.update(hashtags).set({ postsCount: sql`${hashtags.postsCount} + 1` }).where(eq(hashtags.id, hashtagId));
    } else {
      const [result] = await db.insert(hashtags).values({ name, postsCount: 1 });
      hashtagId = (result as any).insertId;
    }
    try {
      await db.insert(postHashtags).values({ postId, hashtagId });
    } catch {
      // duplicate
    }
  }
}
