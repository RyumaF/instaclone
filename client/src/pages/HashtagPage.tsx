import { useState, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useParams } from "wouter";
import PostDetailModal from "@/components/PostDetailModal";
import { Hash } from "lucide-react";

export default function HashtagPage() {
  const { tag } = useParams<{ tag: string }>();
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [cursor, setCursor] = useState<number | undefined>(undefined);
  const [allPosts, setAllPosts] = useState<any[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const loaderRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, isFetching } = trpc.posts.getByHashtag.useQuery(
    { tag: tag || "", cursor },
    { enabled: !!tag }
  );

  useEffect(() => {
    setAllPosts([]);
    setCursor(undefined);
    setHasMore(true);
  }, [tag]);

  useEffect(() => {
    if (data?.items) {
      setAllPosts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const newPosts = data.items.filter((p) => !existingIds.has(p.id));
        return [...prev, ...newPosts];
      });
      if (!data.nextCursor) setHasMore(false);
    }
  }, [data]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !isFetching && data?.nextCursor) {
          setCursor(data.nextCursor);
        }
      },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [hasMore, isFetching, data?.nextCursor]);

  return (
    <div className="max-w-[935px] mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-6 mb-8">
        <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
          <Hash className="w-10 h-10 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold">#{tag}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {allPosts.length > 0 ? `${allPosts.length}+ posts` : ""}
          </p>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-border mb-4" />

      {/* Grid */}
      {isLoading && allPosts.length === 0 ? (
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="skeleton aspect-square" />
          ))}
        </div>
      ) : allPosts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Hash className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">No posts yet</h2>
          <p className="text-muted-foreground text-sm">
            Be the first to post with #{tag}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-1">
            {allPosts.map((post) => (
              <div
                key={post.id}
                className="relative aspect-square cursor-pointer group overflow-hidden"
                onClick={() => setSelectedPostId(post.id)}
              >
                <img
                  src={post.imageUrl}
                  alt="Post"
                  className={`w-full h-full object-cover transition-transform group-hover:scale-105 ${
                    post.filter && post.filter !== "none" ? `filter-${post.filter}` : ""
                  }`}
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="flex items-center gap-4 text-white font-semibold text-sm drop-shadow">
                    <span>♥ {post.likesCount}</span>
                    <span>💬 {post.commentsCount}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {hasMore && (
            <div ref={loaderRef} className="flex justify-center py-6">
              {isFetching && (
                <div className="w-6 h-6 border-2 border-border border-t-foreground rounded-full animate-spin" />
              )}
            </div>
          )}
        </>
      )}

      {selectedPostId && (
        <PostDetailModal postId={selectedPostId} onClose={() => setSelectedPostId(null)} />
      )}
    </div>
  );
}
