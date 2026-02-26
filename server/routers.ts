import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { storagePut } from "./storage";

// ─── Upload helper ────────────────────────────────────────────────────────────

function randomSuffix() {
  return Math.random().toString(36).slice(2, 10);
}

async function uploadBase64Image(base64: string, folder: string): Promise<{ url: string; key: string }> {
  const matches = base64.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
  if (!matches) throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid image data" });
  const mimeType = matches[1];
  const data = Buffer.from(matches[2], "base64");
  const ext = mimeType.split("/")[1] || "jpg";
  const key = `${folder}/${randomSuffix()}.${ext}`;
  const { url } = await storagePut(key, data, mimeType);
  return { url, key };
}

// ─── App Router ───────────────────────────────────────────────────────────────

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── Users ─────────────────────────────────────────────────────────────────

  users: router({
    getProfile: publicProcedure
      .input(z.object({ username: z.string() }))
      .query(async ({ input, ctx }) => {
        const user = await db.getUserByUsername(input.username);
        if (!user) throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
        const stats = await db.getFollowStats(user.id, ctx.user?.id);
        const postsCount = await db.getUserPosts(user.id);
        return { ...user, ...stats, postsCount: postsCount.length };
      }),

    getById: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input, ctx }) => {
        const user = await db.getUserById(input.userId);
        if (!user) throw new TRPCError({ code: "NOT_FOUND" });
        const stats = await db.getFollowStats(user.id, ctx.user?.id);
        return { ...user, ...stats };
      }),

    updateProfile: protectedProcedure
      .input(
        z.object({
          username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_.]+$/).optional(),
          bio: z.string().max(150).optional(),
          website: z.string().url().optional().or(z.literal("")),
          name: z.string().max(64).optional(),
          avatarBase64: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { avatarBase64, ...rest } = input;
        let avatarUrl: string | undefined;
        if (avatarBase64) {
          const { url } = await uploadBase64Image(avatarBase64, `avatars/${ctx.user.id}`);
          avatarUrl = url;
        }
        await db.updateUserProfile(ctx.user.id, { ...rest, ...(avatarUrl ? { avatarUrl } : {}) });
        return { success: true };
      }),

    search: publicProcedure
      .input(z.object({ query: z.string().min(1), limit: z.number().optional() }))
      .query(async ({ input, ctx }) => {
        return db.searchUsers(input.query, ctx.user?.id, input.limit);
      }),

    getSuggested: protectedProcedure.query(async ({ ctx }) => {
      return db.getSuggestedUsers(ctx.user.id);
    }),

    getFollowers: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input, ctx }) => {
        return db.getFollowers(input.userId, ctx.user?.id);
      }),

    getFollowing: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input, ctx }) => {
        return db.getFollowing(input.userId, ctx.user?.id);
      }),
  }),

  // ─── Posts ─────────────────────────────────────────────────────────────────

  posts: router({
    getFeed: protectedProcedure
      .input(z.object({ cursor: z.number().optional(), limit: z.number().optional() }))
      .query(async ({ input, ctx }) => {
        const items = await db.getFeedPosts(ctx.user.id, input.cursor, input.limit);
        const nextCursor = items.length > 0 ? items[items.length - 1]?.id : undefined;
        return { items, nextCursor: items.length === (input.limit ?? 12) ? nextCursor : undefined };
      }),

    getByUser: publicProcedure
      .input(z.object({ userId: z.number(), cursor: z.number().optional(), limit: z.number().optional() }))
      .query(async ({ input, ctx }) => {
        const items = await db.getUserPosts(input.userId, ctx.user?.id, input.cursor, input.limit);
        const nextCursor = items.length > 0 ? items[items.length - 1]?.id : undefined;
        return { items, nextCursor: items.length === (input.limit ?? 12) ? nextCursor : undefined };
      }),

    getById: publicProcedure
      .input(z.object({ postId: z.number() }))
      .query(async ({ input, ctx }) => {
        const post = await db.getPostById(input.postId, ctx.user?.id);
        if (!post) throw new TRPCError({ code: "NOT_FOUND" });
        return post;
      }),

    create: protectedProcedure
      .input(
        z.object({
          imageBase64: z.string(),
          caption: z.string().max(2200).optional(),
          filter: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { url, key } = await uploadBase64Image(input.imageBase64, `posts/${ctx.user.id}`);
        const postId = await db.createPost({
          userId: ctx.user.id,
          imageUrl: url,
          imageKey: key,
          caption: input.caption,
          filter: input.filter,
        });
        if (input.caption) {
          await db.processHashtags(postId, input.caption);
        }
        return { postId };
      }),

    delete: protectedProcedure
      .input(z.object({ postId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.deletePost(input.postId, ctx.user.id);
        return { success: true };
      }),

    getExplore: protectedProcedure
      .input(z.object({ cursor: z.number().optional(), limit: z.number().optional() }))
      .query(async ({ input, ctx }) => {
        const items = await db.getExplorePosts(ctx.user.id, input.cursor, input.limit);
        const nextCursor = items.length > 0 ? items[items.length - 1]?.id : undefined;
        return { items, nextCursor: items.length === (input.limit ?? 24) ? nextCursor : undefined };
      }),

    getByHashtag: publicProcedure
      .input(z.object({ tag: z.string(), cursor: z.number().optional() }))
      .query(async ({ input, ctx }) => {
        const items = await db.getPostsByHashtag(input.tag, ctx.user?.id, input.cursor);
        const nextCursor = items.length > 0 ? items[items.length - 1]?.id : undefined;
        return { items, nextCursor: items.length === 24 ? nextCursor : undefined };
      }),
  }),

  // ─── Likes ─────────────────────────────────────────────────────────────────

  likes: router({
    toggle: protectedProcedure
      .input(z.object({ postId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.toggleLike(ctx.user.id, input.postId);
        if (result.liked) {
          const post = await db.getPostById(input.postId);
          if (post?.userId) {
            await db.createNotification({
              userId: post.userId,
              actorId: ctx.user.id,
              type: "like",
              postId: input.postId,
            });
          }
        }
        return result;
      }),
  }),

  // ─── Comments ──────────────────────────────────────────────────────────────

  comments: router({
    list: publicProcedure
      .input(z.object({ postId: z.number(), limit: z.number().optional() }))
      .query(async ({ input }) => {
        return db.getComments(input.postId, input.limit);
      }),

    add: protectedProcedure
      .input(z.object({ postId: z.number(), content: z.string().min(1).max(500) }))
      .mutation(async ({ input, ctx }) => {
        const commentId = await db.addComment(ctx.user.id, input.postId, input.content);
        const post = await db.getPostById(input.postId);
        if (post?.userId) {
          await db.createNotification({
            userId: post.userId,
            actorId: ctx.user.id,
            type: "comment",
            postId: input.postId,
            commentId,
          });
        }
        return { commentId };
      }),

    delete: protectedProcedure
      .input(z.object({ commentId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.deleteComment(input.commentId, ctx.user.id);
        return { success: true };
      }),
  }),

  // ─── Follows ───────────────────────────────────────────────────────────────

  follows: router({
    toggle: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (input.userId === ctx.user.id) throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot follow yourself" });
        const result = await db.toggleFollow(ctx.user.id, input.userId);
        if (result.following) {
          await db.createNotification({
            userId: input.userId,
            actorId: ctx.user.id,
            type: "follow",
          });
        }
        return result;
      }),

    getStats: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input, ctx }) => {
        return db.getFollowStats(input.userId, ctx.user?.id);
      }),
  }),

  // ─── Stories ───────────────────────────────────────────────────────────────

  stories: router({
    getFeed: protectedProcedure.query(async ({ ctx }) => {
      return db.getActiveStoriesForFeed(ctx.user.id);
    }),

    create: protectedProcedure
      .input(
        z.object({
          imageBase64: z.string(),
          caption: z.string().max(200).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { url, key } = await uploadBase64Image(input.imageBase64, `stories/${ctx.user.id}`);
        const storyId = await db.createStory({
          userId: ctx.user.id,
          imageUrl: url,
          imageKey: key,
          caption: input.caption,
        });
        return { storyId };
      }),

    markViewed: protectedProcedure
      .input(z.object({ storyId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.markStoryViewed(input.storyId, ctx.user.id);
        return { success: true };
      }),
  }),

  // ─── Messages ──────────────────────────────────────────────────────────────

  messages: router({
    getConversations: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserConversations(ctx.user.id);
    }),

    getOrCreate: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const conversationId = await db.getOrCreateConversation(ctx.user.id, input.userId);
        return { conversationId };
      }),

    getMessages: protectedProcedure
      .input(z.object({ conversationId: z.number(), cursor: z.number().optional() }))
      .query(async ({ input, ctx }) => {
        return db.getMessages(input.conversationId, ctx.user.id, input.cursor);
      }),

    send: protectedProcedure
      .input(z.object({ conversationId: z.number(), content: z.string().min(1).max(1000) }))
      .mutation(async ({ input, ctx }) => {
        const msgId = await db.sendMessage(input.conversationId, ctx.user.id, input.content);
        return { messageId: msgId };
      }),
  }),

  // ─── Search ────────────────────────────────────────────────────────────────

  search: router({
    users: publicProcedure
      .input(z.object({ query: z.string().min(1) }))
      .query(async ({ input, ctx }) => {
        return db.searchUsers(input.query, ctx.user?.id);
      }),

    hashtags: publicProcedure
      .input(z.object({ query: z.string().min(1) }))
      .query(async ({ input }) => {
        return db.searchHashtags(input.query);
      }),
  }),

  // ─── Notifications ─────────────────────────────────────────────────────────

  notifications: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getNotifications(ctx.user.id);
    }),

    unreadCount: protectedProcedure.query(async ({ ctx }) => {
      return db.getUnreadNotificationsCount(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
