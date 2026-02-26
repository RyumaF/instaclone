import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import PostCard from "@/components/PostCard";
import StoriesBar from "@/components/StoriesBar";
import FollowButton from "@/components/FollowButton";
import { Link } from "wouter";
import { useEffect, useRef, useState } from "react";

export default function Home() {
  const { user, isAuthenticated, loading } = useAuth();
  const [cursor, setCursor] = useState<number | undefined>(undefined);
  const [allPosts, setAllPosts] = useState<any[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const loaderRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, isFetching } = trpc.posts.getFeed.useQuery(
    { cursor, limit: 12 },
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

  // Infinite scroll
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-border border-t-foreground rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  return (
    <div className="flex justify-center gap-8 px-4 py-6 max-w-[935px] mx-auto">
      {/* Feed */}
      <div className="flex-1 max-w-[470px]">
        <StoriesBar />

        {/* Posts */}
        <div className="mt-4">
          {isLoading && allPosts.length === 0 ? (
            <FeedSkeleton />
          ) : allPosts.length === 0 ? (
            <EmptyFeed />
          ) : (
            <>
              {allPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
              {hasMore && (
                <div ref={loaderRef} className="flex justify-center py-6">
                  {isFetching && (
                    <div className="w-6 h-6 border-2 border-border border-t-foreground rounded-full animate-spin" />
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Right sidebar (desktop only) */}
      <div className="hidden xl:block w-[320px] flex-shrink-0 pt-6">
        {/* Current user */}
        {user && (
          <div className="flex items-center justify-between mb-6">
            <Link href={`/${user.username || user.openId}`}>
              <div className="flex items-center gap-3 cursor-pointer">
                <Avatar className="w-11 h-11">
                  <AvatarImage src={user.avatarUrl || undefined} />
                  <AvatarFallback>{(user.name || "U").charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold">{user.username || user.name}</p>
                  <p className="text-sm text-muted-foreground">{user.name}</p>
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* Suggested users */}
        {suggested && suggested.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-muted-foreground">Suggested for you</p>
              <Link href="/explore">
                <span className="text-xs font-semibold cursor-pointer hover:opacity-70">See All</span>
              </Link>
            </div>
            <div className="space-y-3">
              {suggested.map((sugUser) => (
                <div key={sugUser.id} className="flex items-center justify-between">
                  <Link href={`/${sugUser.username || sugUser.id}`}>
                    <div className="flex items-center gap-3 cursor-pointer">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={sugUser.avatarUrl || undefined} />
                        <AvatarFallback className="text-xs">
                          {(sugUser.name || sugUser.username || "U").charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-semibold">{sugUser.username || sugUser.name}</p>
                        <p className="text-xs text-muted-foreground">Suggested for you</p>
                      </div>
                    </div>
                  </Link>
                  <FollowButton userId={sugUser.id} isFollowing={false} size="sm" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-xs text-muted-foreground space-y-2">
          <p>© 2026 Instgram from Manus</p>
        </div>
      </div>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="border border-border rounded-sm max-w-[470px] mx-auto">
          <div className="flex items-center gap-3 p-4">
            <div className="skeleton w-10 h-10 rounded-full" />
            <div className="skeleton h-4 w-32 rounded" />
          </div>
          <div className="skeleton w-full aspect-square" />
          <div className="p-4 space-y-2">
            <div className="skeleton h-4 w-24 rounded" />
            <div className="skeleton h-4 w-48 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyFeed() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div
        className="w-16 h-16 rounded-full mb-4 flex items-center justify-center"
        style={{ background: "var(--ig-gradient)" }}
      >
        <svg viewBox="0 0 24 24" fill="white" className="w-8 h-8">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      </div>
      <h2 className="text-xl font-semibold mb-2">Welcome to Instgram</h2>
      <p className="text-muted-foreground text-sm mb-6 max-w-xs">
        Follow people to see their photos and stories in your feed.
      </p>
      <Link href="/explore">
        <Button>Discover People</Button>
      </Link>
    </div>
  );
}

function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-[900px] flex flex-col md:flex-row items-center gap-12">
        {/* Phone mockup */}
        <div className="hidden md:block flex-1">
          <div className="relative mx-auto w-[280px] h-[480px] bg-gradient-to-br from-purple-400 via-pink-400 to-orange-400 rounded-[40px] shadow-2xl flex items-center justify-center">
            <div className="w-[260px] h-[460px] bg-white rounded-[36px] overflow-hidden flex flex-col">
              <div className="bg-white border-b border-gray-100 p-4 flex items-center gap-2">
                <div className="w-5 h-5 rounded" style={{ background: "var(--ig-gradient)" }} />
                <span className="font-semibold text-sm">Instgram</span>
              </div>
              <div className="flex-1 p-3 space-y-3 overflow-hidden">
                {[1, 2].map((i) => (
                  <div key={i} className="border border-gray-100 rounded-lg overflow-hidden">
                    <div className="flex items-center gap-2 p-2">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-400 to-pink-400" />
                      <div className="h-2 w-16 bg-gray-200 rounded" />
                    </div>
                    <div className="w-full h-32 bg-gradient-to-br from-blue-100 to-purple-100" />
                    <div className="p-2 space-y-1">
                      <div className="h-2 w-12 bg-gray-200 rounded" />
                      <div className="h-2 w-24 bg-gray-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Login card */}
        <div className="w-full max-w-[350px]">
          <div className="border border-border rounded-sm p-10 bg-card mb-3">
            <div className="flex justify-center mb-8">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl" style={{ background: "var(--ig-gradient)" }}>
                  <svg viewBox="0 0 24 24" fill="white" className="w-10 h-10 p-2">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </div>
                <span className="text-2xl font-bold tracking-tight">Instgram</span>
              </div>
            </div>
            <a href={getLoginUrl()} className="block">
              <Button
                className="w-full font-semibold"
                style={{ background: "var(--ig-gradient)", border: "none" }}
              >
                Log in with Manus
              </Button>
            </a>
          </div>
          <div className="border border-border rounded-sm p-6 bg-card text-center">
            <p className="text-sm">
              Don't have an account?{" "}
              <a href={getLoginUrl()} className="text-blue-500 font-semibold hover:text-blue-600">
                Sign up
              </a>
            </p>
          </div>

          {/* App download hint */}
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground mb-4">Get the app.</p>
            <div className="flex justify-center gap-2">
              <div className="border border-border rounded-lg px-4 py-2 text-xs text-muted-foreground">
                App Store
              </div>
              <div className="border border-border rounded-lg px-4 py-2 text-xs text-muted-foreground">
                Google Play
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
