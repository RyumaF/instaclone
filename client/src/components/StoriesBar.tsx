import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Plus } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import StoryViewer from "./StoryViewer";
import CreateStoryModal from "./CreateStoryModal";

export default function StoriesBar() {
  const { user, isAuthenticated } = useAuth();
  const { data: storiesData } = trpc.stories.getFeed.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const [viewingIndex, setViewingIndex] = useState<number | null>(null);
  const [showCreateStory, setShowCreateStory] = useState(false);

  if (!isAuthenticated) return null;

  return (
    <>
      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide px-4 py-4 border-b border-border">
        {/* Your story */}
        <div
          className="flex flex-col items-center gap-1 flex-shrink-0 cursor-pointer"
          onClick={() => setShowCreateStory(true)}
        >
          <div className="relative">
            <Avatar className="w-16 h-16 ring-2 ring-border">
              <AvatarImage src={user?.avatarUrl || undefined} />
              <AvatarFallback className="text-lg">
                {(user?.name || user?.username || "U").charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center ring-2 ring-background">
              <Plus className="w-3 h-3 text-white stroke-[3]" />
            </div>
          </div>
          <span className="text-xs text-center w-16 truncate">Your story</span>
        </div>

        {/* Other users' stories */}
        {storiesData?.map((userStory, index) => (
          <div
            key={userStory.user.id}
            className="flex flex-col items-center gap-1 flex-shrink-0 cursor-pointer"
            onClick={() => setViewingIndex(index)}
          >
            <div className={userStory.hasUnviewed ? "story-ring" : "story-ring-viewed"}>
              <div className="story-ring-inner">
                <Avatar className="w-14 h-14">
                  <AvatarImage src={userStory.user.avatarUrl || undefined} />
                  <AvatarFallback className="text-sm">
                    {(userStory.user.username || userStory.user.name || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </div>
            </div>
            <span className="text-xs text-center w-16 truncate">
              {userStory.user.username || userStory.user.name}
            </span>
          </div>
        ))}
      </div>

      {viewingIndex !== null && storiesData && (
        <StoryViewer
          stories={storiesData}
          initialIndex={viewingIndex}
          onClose={() => setViewingIndex(null)}
        />
      )}

      {showCreateStory && <CreateStoryModal onClose={() => setShowCreateStory(false)} />}
    </>
  );
}
