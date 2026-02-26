import { useState, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Smile } from "lucide-react";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import PostDetailModal from "./PostDetailModal";

interface PostCardProps {
  post: {
    id: number;
    imageUrl: string;
    caption?: string | null;
    filter?: string | null;
    likesCount: number;
    commentsCount: number;
    createdAt: Date;
    isLiked: boolean;
    author?: {
      id: number;
      username?: string | null;
      name?: string | null;
      avatarUrl?: string | null;
    } | null;
  };
}

export default function PostCard({ post }: PostCardProps) {
  const { isAuthenticated } = useAuth();
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [heartAnim, setHeartAnim] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const utils = trpc.useUtils();

  const toggleLike = trpc.likes.toggle.useMutation({
    onMutate: () => {
      const newLiked = !isLiked;
      setIsLiked(newLiked);
      setLikesCount((c) => c + (newLiked ? 1 : -1));
      if (newLiked) {
        setHeartAnim(true);
        setTimeout(() => setHeartAnim(false), 300);
      }
    },
    onError: () => {
      setIsLiked(post.isLiked);
      setLikesCount(post.likesCount);
    },
    onSuccess: (data) => {
      setLikesCount(data.count);
    },
  });

  const addComment = trpc.comments.add.useMutation({
    onSuccess: () => {
      setCommentInput("");
      utils.comments.list.invalidate({ postId: post.id });
    },
    onError: (err) => toast.error(err.message),
  });

  const handleLike = () => {
    if (!isAuthenticated) {
      toast.error("Please log in to like posts");
      return;
    }
    toggleLike.mutate({ postId: post.id });
  };

  const handleDoubleClick = () => {
    if (!isAuthenticated || isLiked) return;
    handleLike();
  };

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error("Please log in to comment");
      return;
    }
    if (!commentInput.trim()) return;
    addComment.mutate({ postId: post.id, content: commentInput.trim() });
  };

  const filterClass = post.filter && post.filter !== "none" ? `filter-${post.filter}` : "";
  const authorName = post.author?.username || post.author?.name || "user";
  const authorHref = `/${post.author?.username || post.author?.id}`;

  return (
    <>
      <article className="border border-border rounded-sm bg-card mb-4 max-w-[470px] mx-auto fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3">
          <Link href={authorHref}>
            <div className="flex items-center gap-3 cursor-pointer">
              <div className="story-ring">
                <div className="story-ring-inner">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={post.author?.avatarUrl || undefined} />
                    <AvatarFallback className="text-xs">
                      {authorName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight">{authorName}</p>
              </div>
            </div>
          </Link>
          <button className="p-1 hover:opacity-70 transition-opacity">
            <MoreHorizontal className="w-5 h-5" />
          </button>
        </div>

        {/* Image */}
        <div
          className="relative bg-black cursor-pointer"
          onDoubleClick={handleDoubleClick}
          onClick={() => setShowDetail(true)}
        >
          <img
            src={post.imageUrl}
            alt="Post"
            className={`w-full aspect-square object-cover ${filterClass}`}
            loading="lazy"
          />
          {/* Double-tap heart animation */}
          {heartAnim && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Heart className="w-24 h-24 fill-white text-white heart-pop drop-shadow-lg" />
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-4 pt-3 pb-1">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-4">
              <button onClick={handleLike} className="transition-transform active:scale-90">
                <Heart
                  className={`w-6 h-6 transition-colors ${
                    isLiked ? "fill-red-500 text-red-500 heart-pop" : "stroke-[1.5] hover:opacity-60"
                  }`}
                />
              </button>
              <button onClick={() => setShowDetail(true)} className="hover:opacity-60 transition-opacity">
                <MessageCircle className="w-6 h-6 stroke-[1.5]" />
              </button>
              <button className="hover:opacity-60 transition-opacity">
                <Send className="w-6 h-6 stroke-[1.5]" />
              </button>
            </div>
            <button className="hover:opacity-60 transition-opacity">
              <Bookmark className="w-6 h-6 stroke-[1.5]" />
            </button>
          </div>

          {/* Likes count */}
          {likesCount > 0 && (
            <p className="text-sm font-semibold mb-1">
              {likesCount.toLocaleString()} {likesCount === 1 ? "like" : "likes"}
            </p>
          )}

          {/* Caption */}
          {post.caption && (
            <p className="text-sm mb-1">
              <Link href={authorHref}>
                <span className="font-semibold cursor-pointer hover:opacity-70">{authorName}</span>
              </Link>{" "}
              <CaptionWithHashtags text={post.caption} />
            </p>
          )}

          {/* View all comments */}
          {post.commentsCount > 0 && (
            <button
              onClick={() => setShowDetail(true)}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              View all {post.commentsCount} comments
            </button>
          )}

          {/* Timestamp */}
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide mt-1">
            {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
          </p>
        </div>

        {/* Comment input */}
        {isAuthenticated && (
          <form onSubmit={handleComment} className="flex items-center gap-2 px-4 py-3 border-t border-border">
            <Smile className="w-5 h-5 text-muted-foreground flex-shrink-0" />
            <input
              type="text"
              placeholder="Add a comment..."
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
            />
            {commentInput.trim() && (
              <button
                type="submit"
                disabled={addComment.isPending}
                className="text-sm font-semibold text-blue-500 hover:text-blue-600 transition-colors disabled:opacity-50"
              >
                Post
              </button>
            )}
          </form>
        )}
      </article>

      {showDetail && (
        <PostDetailModal postId={post.id} onClose={() => setShowDetail(false)} />
      )}
    </>
  );
}

function CaptionWithHashtags({ text }: { text: string }) {
  const parts = text.split(/(#\w+)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("#") ? (
          <Link key={i} href={`/tags/${part.slice(1)}`}>
            <span className="text-blue-500 cursor-pointer hover:underline">{part}</span>
          </Link>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}
