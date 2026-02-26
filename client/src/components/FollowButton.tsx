import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";

interface FollowButtonProps {
  userId: number;
  isFollowing: boolean;
  onToggle?: (following: boolean) => void;
  size?: "sm" | "default";
}

export default function FollowButton({ userId, isFollowing: initialFollowing, onToggle, size = "default" }: FollowButtonProps) {
  const { isAuthenticated } = useAuth();
  const [isFollowing, setIsFollowing] = useState(initialFollowing);
  const utils = trpc.useUtils();

  const toggle = trpc.follows.toggle.useMutation({
    onMutate: () => {
      const next = !isFollowing;
      setIsFollowing(next);
      onToggle?.(next);
    },
    onSuccess: (data) => {
      setIsFollowing(data.following);
      onToggle?.(data.following);
      utils.users.getProfile.invalidate();
    },
    onError: () => {
      setIsFollowing(initialFollowing);
      onToggle?.(initialFollowing);
      toast.error("Failed to update follow status");
    },
  });

  const handleClick = () => {
    if (!isAuthenticated) {
      toast.error("Please log in to follow users");
      return;
    }
    toggle.mutate({ userId });
  };

  return (
    <Button
      variant={isFollowing ? "outline" : "default"}
      size={size}
      onClick={handleClick}
      disabled={toggle.isPending}
      className={`font-semibold transition-all ${
        isFollowing
          ? "hover:bg-destructive/10 hover:text-destructive hover:border-destructive"
          : ""
      }`}
    >
      {isFollowing ? "Following" : "Follow"}
    </Button>
  );
}
