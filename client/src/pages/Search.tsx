import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import FollowButton from "@/components/FollowButton";
import { Link } from "wouter";
import { Search as SearchIcon, Hash, X } from "lucide-react";

export default function Search() {
  const { isAuthenticated } = useAuth();
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "users" | "tags">("all");

  const enabled = query.trim().length >= 1;

  const { data: users, isLoading: usersLoading } = trpc.search.users.useQuery(
    { query: query.trim() },
    { enabled }
  );

  const { data: hashtags, isLoading: tagsLoading } = trpc.search.hashtags.useQuery(
    { query: query.trim() },
    { enabled }
  );

  const isLoading = usersLoading || tagsLoading;

  return (
    <div className="max-w-[600px] mx-auto px-4 py-6">
      <h1 className="text-xl font-semibold mb-4">Search</h1>

      {/* Search input */}
      <div className="relative mb-6">
        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search users, hashtags..."
          className="pl-10 pr-10 bg-secondary border-none rounded-xl"
          autoFocus
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-70"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Tabs */}
      {query && (
        <div className="flex gap-2 mb-4">
          {(["all", "users", "tags"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                activeTab === tab
                  ? "bg-foreground text-background"
                  : "bg-secondary text-foreground hover:bg-secondary/80"
              }`}
            >
              {tab === "all" ? "All" : tab === "users" ? "Users" : "Tags"}
            </button>
          ))}
        </div>
      )}

      {/* Results */}
      {!query ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <SearchIcon className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">Search</h2>
          <p className="text-muted-foreground text-sm">
            Find people and hashtags to follow.
          </p>
        </div>
      ) : isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="skeleton w-11 h-11 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-32 rounded" />
                <div className="skeleton h-3 w-24 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1">
          {/* Users */}
          {(activeTab === "all" || activeTab === "users") && users && users.length > 0 && (
            <>
              {activeTab === "all" && (
                <p className="text-sm font-semibold text-muted-foreground mb-3">Users</p>
              )}
              {users.map((user) => (
                <Link key={user.id} href={`/${user.username || user.id}`}>
                  <div className="flex items-center gap-3 py-2 px-2 hover:bg-secondary rounded-lg transition-colors cursor-pointer">
                    <Avatar className="w-11 h-11">
                      <AvatarImage src={user.avatarUrl || undefined} />
                      <AvatarFallback>
                        {(user.username || user.name || "U").charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {user.username || user.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{user.name}</p>
                    </div>
                    {isAuthenticated && (
                      <FollowButton
                        userId={user.id}
                        isFollowing={(user as any).isFollowing ?? false}
                        size="sm"
                      />
                    )}
                  </div>
                </Link>
              ))}
            </>
          )}

          {/* Hashtags */}
          {(activeTab === "all" || activeTab === "tags") && hashtags && hashtags.length > 0 && (
            <>
              {activeTab === "all" && (
                <p className="text-sm font-semibold text-muted-foreground mt-4 mb-3">Hashtags</p>
              )}
              {hashtags.map((tag) => (
                <Link key={tag.id} href={`/tags/${tag.name}`}>
                  <div className="flex items-center gap-3 py-2 px-2 hover:bg-secondary rounded-lg transition-colors cursor-pointer">
                    <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                      <Hash className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">#{tag.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {tag.postsCount.toLocaleString()} posts
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </>
          )}

          {/* No results */}
          {(!users || users.length === 0) && (!hashtags || hashtags.length === 0) && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-lg font-semibold mb-2">No results found</p>
              <p className="text-muted-foreground text-sm">
                Try searching for a different username or hashtag.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
