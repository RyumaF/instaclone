import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Smile, X } from "lucide-react";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";

interface PostDetailModalProps {
  postId: number;
  onClose: () => void;
}

export default function PostDetailModal({ postId, onClose }: PostDetailModalProps) {
  const { isAuthenticated } = useAuth();
  const [commentInput, setCommentInput] = useState("");

  const { data: post, isLoading } = trpc.posts.getById.useQuery({ postId });
  const { data: comments } = trpc.comments.list.useQuery({ postId, limit: 50 });
  const utils = trpc.useUtils();

  const [isLiked, setIsLiked] = useState<boolean | null>(null);
  const [likesCount, setLikesCount] = useState<number | null>(null);

  const currentLiked = isLiked !== null ? isLiked : post?.isLiked ?? false;
  const currentLikes = likesCount !== null ? likesCount : post?.likesCount ?? 0;

  const toggleLike = trpc.likes.toggle.useMutation({
    onMutate: () => {
      setIsLiked(!currentLiked);
      setLikesCount(currentLikes + (currentLiked ? -1 : 1));
    },
    onSuccess: (data) => {
      setLikesCount(data.count);
      setIsLiked(data.liked);
    },
    onError: () => {
      setIsLiked(post?.isLiked ?? false);
      setLikesCount(post?.likesCount ?? 0);
    },
  });

  const addComment = trpc.comments.add.useMutation({
    onSuccess: () => {
      setCommentInput("");
      utils.comments.list.invalidate({ postId });
      utils.posts.getById.invalidate({ postId });
    },
    onError: (err) => toast.error(err.message),
  });

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !commentInput.trim()) return;
    addComment.mutate({ postId, content: commentInput.trim() });
  };

  const filterClass = post?.filter && post.filter !== "none" ? `filter-${post.filter}` : "";
  const authorName = post?.author?.username || post?.author?.name || "user";

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[900px] p-0 overflow-hidden gap-0 rounded-xl h-[600px]">
        <div className="flex h-full">
          {/* Image */}
          <div className="flex-1 bg-black flex items-center justify-center">
            {isLoading ? (
              <div className="skeleton w-full h-full" />
            ) : post ? (
              <img
                src={post.imageUrl}
                alt="Post"
                className={`max-h-full max-w-full object-contain ${filterClass}`}
              />
            ) : null}
          </div>

          {/* Right panel */}
          <div className="w-[340px] flex flex-col border-l border-border">
            {/* Author header */}
            {post && (
              <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-shrink-0">
                <Link href={`/${post.author?.username || post.author?.id}`} onClick={onClose}>
                  <div className="flex items-center gap-3 cursor-pointer">
                    <Avatar className="w-8 h-8">
                      <AvatarImage src={post.author?.avatarUrl || undefined} />
                      <AvatarFallback className="text-xs">
                        {authorName.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-semibold">{authorName}</span>
                  </div>
                </Link>
                <button className="hover:opacity-70">
                  <MoreHorizontal className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* Comments */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {/* Caption as first comment */}
              {post?.caption && (
                <div className="flex gap-3">
                  <Avatar className="w-8 h-8 flex-shrink-0">
                    <AvatarImage src={post.author?.avatarUrl || undefined} />
                    <AvatarFallback className="text-xs">
                      {authorName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm">
                      <span className="font-semibold">{authorName}</span>{" "}
                      {post.caption}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              )}

              {/* Comments list */}
              {comments?.map((comment) => (
                <div key={comment.id} className="flex gap-3">
                  <Avatar className="w-8 h-8 flex-shrink-0">
                    <AvatarImage src={comment.author?.avatarUrl || undefined} />
                    <AvatarFallback className="text-xs">
                      {(comment.author?.username || comment.author?.name || "U").charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm">
                      <span className="font-semibold">
                        {comment.author?.username || comment.author?.name}
                      </span>{" "}
                      {comment.content}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Actions */}
            {post && (
              <div className="border-t border-border px-4 py-3 flex-shrink-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => {
                        if (!isAuthenticated) return;
                        toggleLike.mutate({ postId });
                      }}
                    >
                      <Heart
                        className={`w-6 h-6 transition-colors ${
                          currentLiked ? "fill-red-500 text-red-500" : "stroke-[1.5] hover:opacity-60"
                        }`}
                      />
                    </button>
                    <button className="hover:opacity-60">
                      <MessageCircle className="w-6 h-6 stroke-[1.5]" />
                    </button>
                    <button className="hover:opacity-60">
                      <Send className="w-6 h-6 stroke-[1.5]" />
                    </button>
                  </div>
                  <button className="hover:opacity-60">
                    <Bookmark className="w-6 h-6 stroke-[1.5]" />
                  </button>
                </div>
                {currentLikes > 0 && (
                  <p className="text-sm font-semibold mb-1">
                    {currentLikes.toLocaleString()} {currentLikes === 1 ? "like" : "likes"}
                  </p>
                )}
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                  {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                </p>
              </div>
            )}

            {/* Comment input */}
            {isAuthenticated && (
              <form
                onSubmit={handleComment}
                className="flex items-center gap-2 px-4 py-3 border-t border-border flex-shrink-0"
              >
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
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
