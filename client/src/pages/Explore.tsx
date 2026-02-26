import { useState, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import FollowButton from "@/components/FollowButton";
import PostDetailModal from "@/components/PostDetailModal";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";

export default function Explore() {
  const { isAuthenticated } = useAuth();
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [cursor, setCursor] = useState<number | undefined>(undefined);
  const [allPosts, setAllPosts] = useState<any[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const loaderRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, isFetching } = trpc.posts.getExplore.useQuery(
    { cursor, limit: 24 },
    { enabled: isAuthenticated }
  );

  const { data: suggested } = trpc.users.getSuggested.useQuery(undefined, {
    enabled: isAuthenticated,
  });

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

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-lg font-semibold">Log in to explore</p>
        <a href={getLoginUrl()}>
          <Button>Log in</Button>
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-[935px] mx-auto px-4 py-6">
      {/* Suggested users */}
      {suggested && suggested.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold text-muted-foreground mb-4">Suggested for you</h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {suggested.map((user) => (
              <div
                key={user.id}
                className="flex flex-col items-center gap-2 flex-shrink-0 w-[120px] border border-border rounded-xl p-4 bg-card"
              >
                <Link href={`/${user.username || user.id}`}>
                  <div className="story-ring cursor-pointer">
                    <div className="story-ring-inner">
                      <Avatar className="w-14 h-14">
                        <AvatarImage src={user.avatarUrl || undefined} />
                        <AvatarFallback>
                          {(user.name || user.username || "U").charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                  </div>
                </Link>
                <div className="text-center">
                  <p className="text-xs font-semibold truncate w-full">
                    {user.username || user.name}
                  </p>
                  <p className="text-xs text-muted-foreground">Suggested</p>
                </div>
                <FollowButton userId={user.id} isFollowing={false} size="sm" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Photo grid */}
      <h2 className="text-sm font-semibold text-muted-foreground mb-4">Explore</h2>
      {isLoading && allPosts.length === 0 ? (
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="skeleton aspect-square" />
          ))}
        </div>
      ) : allPosts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-xl font-semibold mb-2">Nothing to explore yet</p>
          <p className="text-muted-foreground text-sm">
            Follow more people to see their posts here.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-1">
            {allPosts.map((post, index) => {
              // Make every 7th post large (2x2)
              const isLarge = index % 7 === 0;
              return (
                <div
                  key={post.id}
                  className={`relative cursor-pointer group overflow-hidden ${
                    isLarge ? "col-span-2 row-span-2" : ""
                  } aspect-square`}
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
              );
            })}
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
