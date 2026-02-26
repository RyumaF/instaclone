import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import FollowButton from "@/components/FollowButton";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { getLoginUrl } from "@/const";
import { Heart, MessageCircle, UserPlus, AtSign } from "lucide-react";

export default function Notifications() {
  const { isAuthenticated } = useAuth();
  const { data: notifications, isLoading } = trpc.notifications.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-lg font-semibold">Log in to see notifications</p>
        <a href={getLoginUrl()}>
          <Button>Log in</Button>
        </a>
      </div>
    );
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "like": return <Heart className="w-4 h-4 text-red-500 fill-red-500" />;
      case "comment": return <MessageCircle className="w-4 h-4 text-blue-500" />;
      case "follow": return <UserPlus className="w-4 h-4 text-green-500" />;
      case "mention": return <AtSign className="w-4 h-4 text-purple-500" />;
      default: return null;
    }
  };

  const getMessage = (type: string, actorName: string) => {
    switch (type) {
      case "like": return `${actorName} liked your photo.`;
      case "comment": return `${actorName} commented on your photo.`;
      case "follow": return `${actorName} started following you.`;
      case "mention": return `${actorName} mentioned you in a comment.`;
      default: return `${actorName} interacted with your post.`;
    }
  };

  return (
    <div className="max-w-[600px] mx-auto px-4 py-6">
      <h1 className="text-xl font-semibold mb-6">Notifications</h1>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="skeleton w-11 h-11 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-48 rounded" />
                <div className="skeleton h-3 w-24 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : notifications?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Heart className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">Activity On Your Posts</h2>
          <p className="text-muted-foreground text-sm">
            When someone likes or comments on one of your posts, you'll see it here.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {/* Today */}
          <p className="text-sm font-semibold text-muted-foreground mb-3">Today</p>
          {notifications?.map((notif) => {
            const actorName = notif.actor?.username || notif.actor?.name || "Someone";
            return (
              <div key={notif.id} className="flex items-center gap-3 py-2 hover:bg-secondary rounded-lg px-2 transition-colors">
                <div className="relative">
                  <Link href={`/${notif.actor?.username || notif.actor?.id}`}>
                    <Avatar className="w-11 h-11 cursor-pointer">
                      <AvatarImage src={notif.actor?.avatarUrl || undefined} />
                      <AvatarFallback className="text-sm">
                        {actorName.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Link>
                  <div className="absolute -bottom-0.5 -right-0.5 bg-background rounded-full p-0.5">
                    {getIcon(notif.type)}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm">
                    <Link href={`/${notif.actor?.username || notif.actor?.id}`}>
                      <span className="font-semibold cursor-pointer hover:opacity-70">{actorName}</span>
                    </Link>{" "}
                    {getMessage(notif.type, "").replace(actorName + " ", "")}
                    {" "}
                    <span className="text-muted-foreground text-xs">
                      {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                    </span>
                  </p>
                </div>

                {/* Action or post thumbnail */}
                {notif.type === "follow" ? (
                  <FollowButton userId={notif.actorId} isFollowing={false} size="sm" />
                ) : notif.postId ? (
                  <div className="w-11 h-11 flex-shrink-0 bg-secondary rounded overflow-hidden">
                    <img
                      src=""
                      alt=""
                      className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
