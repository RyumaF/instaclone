import { useState, useEffect, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Story {
  id: number;
  imageUrl: string;
  caption?: string | null;
  createdAt: Date;
}

interface UserStory {
  user: {
    id: number;
    username?: string | null;
    name?: string | null;
    avatarUrl?: string | null;
  };
  stories: Story[];
  hasUnviewed: boolean;
}

interface StoryViewerProps {
  stories: UserStory[];
  initialIndex: number;
  onClose: () => void;
}

const STORY_DURATION = 5000;

export default function StoryViewer({ stories, initialIndex, onClose }: StoryViewerProps) {
  const [userIndex, setUserIndex] = useState(initialIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const markViewed = trpc.stories.markViewed.useMutation();

  const currentUserStory = stories[userIndex];
  const currentStory = currentUserStory?.stories[storyIndex];

  const goNext = useCallback(() => {
    const userStory = stories[userIndex];
    if (!userStory) return;

    if (storyIndex < userStory.stories.length - 1) {
      setStoryIndex((s) => s + 1);
      setProgress(0);
    } else if (userIndex < stories.length - 1) {
      setUserIndex((u) => u + 1);
      setStoryIndex(0);
      setProgress(0);
    } else {
      onClose();
    }
  }, [userIndex, storyIndex, stories, onClose]);

  const goPrev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((s) => s - 1);
      setProgress(0);
    } else if (userIndex > 0) {
      setUserIndex((u) => u - 1);
      setStoryIndex(0);
      setProgress(0);
    }
  }, [userIndex, storyIndex]);

  useEffect(() => {
    if (!currentStory) return;
    markViewed.mutate({ storyId: currentStory.id });
  }, [currentStory?.id]);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          goNext();
          return 0;
        }
        return p + (100 / (STORY_DURATION / 100));
      });
    }, 100);
    return () => clearInterval(interval);
  }, [isPaused, goNext, userIndex, storyIndex]);

  useEffect(() => {
    setProgress(0);
  }, [userIndex, storyIndex]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev, onClose]);

  if (!currentUserStory || !currentStory) return null;

  const authorName = currentUserStory.user.username || currentUserStory.user.name || "user";

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[400px] h-full max-h-[700px] rounded-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        {/* Progress bars */}
        <div className="absolute top-0 left-0 right-0 z-10 flex gap-1 p-2">
          {currentUserStory.stories.map((_, i) => (
            <div key={i} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-none"
                style={{
                  width:
                    i < storyIndex ? "100%" : i === storyIndex ? `${progress}%` : "0%",
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-4 left-0 right-0 z-10 flex items-center justify-between px-4 pt-4">
          <div className="flex items-center gap-2">
            <Avatar className="w-8 h-8 ring-2 ring-white">
              <AvatarImage src={currentUserStory.user.avatarUrl || undefined} />
              <AvatarFallback className="text-xs">{authorName.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span className="text-white text-sm font-semibold drop-shadow">{authorName}</span>
            <span className="text-white/70 text-xs">
              {formatDistanceToNow(new Date(currentStory.createdAt), { addSuffix: true })}
            </span>
          </div>
          <button onClick={onClose} className="text-white hover:opacity-70">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Story image */}
        <img
          src={currentStory.imageUrl}
          alt="Story"
          className="w-full h-full object-cover"
        />

        {/* Caption */}
        {currentStory.caption && (
          <div className="absolute bottom-8 left-0 right-0 px-4">
            <p className="text-white text-sm text-center drop-shadow-lg bg-black/20 rounded-lg px-3 py-2">
              {currentStory.caption}
            </p>
          </div>
        )}

        {/* Navigation areas */}
        <button
          className="absolute left-0 top-0 bottom-0 w-1/3 z-20"
          onClick={(e) => { e.stopPropagation(); goPrev(); }}
        />
        <button
          className="absolute right-0 top-0 bottom-0 w-1/3 z-20"
          onClick={(e) => { e.stopPropagation(); goNext(); }}
        />
      </div>

      {/* Prev/Next user buttons */}
      {userIndex > 0 && (
        <button
          className="absolute left-4 top-1/2 -translate-y-1/2 text-white bg-black/40 rounded-full p-2 hover:bg-black/60 transition-colors"
          onClick={(e) => { e.stopPropagation(); setUserIndex((u) => u - 1); setStoryIndex(0); setProgress(0); }}
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}
      {userIndex < stories.length - 1 && (
        <button
          className="absolute right-4 top-1/2 -translate-y-1/2 text-white bg-black/40 rounded-full p-2 hover:bg-black/60 transition-colors"
          onClick={(e) => { e.stopPropagation(); setUserIndex((u) => u + 1); setStoryIndex(0); setProgress(0); }}
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}
    </div>
  );
}
