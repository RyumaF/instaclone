import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import FollowButton from "@/components/FollowButton";
import PostDetailModal from "@/components/PostDetailModal";
import { Grid3x3, Bookmark, Tag, Settings } from "lucide-react";
import { toast } from "sonner";
import { useParams } from "wouter";

export default function Profile() {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser, isAuthenticated } = useAuth();
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const utils = trpc.useUtils();

  const { data: profile, isLoading } = trpc.users.getProfile.useQuery(
    { username: username || "" },
    { enabled: !!username }
  );

  const { data: postsData } = trpc.posts.getByUser.useQuery(
    { userId: profile?.id || 0, limit: 30 },
    { enabled: !!profile?.id }
  );

  const isOwnProfile = currentUser?.id === profile?.id;

  if (isLoading) {
    return <ProfileSkeleton />;
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <p className="text-xl font-semibold">User not found</p>
        <p className="text-muted-foreground mt-2">The page you're looking for doesn't exist.</p>
      </div>
    );
  }

  const displayName = profile.username || profile.name || "user";

  return (
    <div className="max-w-[935px] mx-auto px-4 py-8">
      {/* Profile header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-8 mb-10">
        {/* Avatar */}
        <div className="flex-shrink-0">
          <div className="story-ring">
            <div className="story-ring-inner" style={{ padding: "3px" }}>
              <Avatar className="w-[150px] h-[150px]">
                <AvatarImage src={profile.avatarUrl || undefined} />
                <AvatarFallback className="text-4xl">
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <h1 className="text-xl font-light">{displayName}</h1>
            {isOwnProfile ? (
              <>
                <Button variant="outline" size="sm" onClick={() => setShowEditProfile(true)}>
                  Edit profile
                </Button>
                <button className="hover:opacity-70">
                  <Settings className="w-5 h-5" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <FollowButton
                  userId={profile.id}
                  isFollowing={profile.isFollowing}
                />
                <Button variant="outline" size="sm">Message</Button>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="flex gap-8 mb-4">
            <div className="text-center sm:text-left">
              <span className="font-semibold">{postsData?.items.length ?? 0}</span>
              <span className="text-sm ml-1">posts</span>
            </div>
            <div className="text-center sm:text-left cursor-pointer hover:opacity-70">
              <span className="font-semibold">{profile.followersCount}</span>
              <span className="text-sm ml-1">followers</span>
            </div>
            <div className="text-center sm:text-left cursor-pointer hover:opacity-70">
              <span className="font-semibold">{profile.followingCount}</span>
              <span className="text-sm ml-1">following</span>
            </div>
          </div>

          {/* Bio */}
          <div>
            {profile.name && profile.username && (
              <p className="font-semibold text-sm">{profile.name}</p>
            )}
            {profile.bio && <p className="text-sm whitespace-pre-wrap">{profile.bio}</p>}
            {profile.website && (
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-500 hover:underline"
              >
                {profile.website}
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-t border-border">
        <div className="flex justify-center gap-12">
          <button className="flex items-center gap-1 py-3 border-t-2 border-foreground text-xs font-semibold uppercase tracking-wider">
            <Grid3x3 className="w-3 h-3" />
            Posts
          </button>
          {isOwnProfile && (
            <button className="flex items-center gap-1 py-3 border-t-2 border-transparent text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">
              <Bookmark className="w-3 h-3" />
              Saved
            </button>
          )}
          <button className="flex items-center gap-1 py-3 border-t-2 border-transparent text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">
            <Tag className="w-3 h-3" />
            Tagged
          </button>
        </div>
      </div>

      {/* Photo grid */}
      {postsData?.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full border-2 border-foreground flex items-center justify-center mb-4">
            <Grid3x3 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-semibold mb-2">
            {isOwnProfile ? "Share Photos" : "No Posts Yet"}
          </h2>
          {isOwnProfile && (
            <p className="text-muted-foreground text-sm">
              When you share photos, they will appear on your profile.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1 mt-1">
          {postsData?.items.map((post) => (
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
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <div className="flex items-center gap-4 text-white font-semibold text-sm">
                  <span>♥ {post.likesCount}</span>
                  <span>💬 {post.commentsCount}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Post detail modal */}
      {selectedPostId && (
        <PostDetailModal postId={selectedPostId} onClose={() => setSelectedPostId(null)} />
      )}

      {/* Edit profile modal */}
      {showEditProfile && (
        <EditProfileModal
          user={profile}
          onClose={() => {
            setShowEditProfile(false);
            utils.users.getProfile.invalidate({ username });
          }}
        />
      )}
    </div>
  );
}

function EditProfileModal({ user, onClose }: { user: any; onClose: () => void }) {
  const [name, setName] = useState(user.name || "");
  const [username, setUsername] = useState(user.username || "");
  const [bio, setBio] = useState(user.bio || "");
  const [website, setWebsite] = useState(user.website || "");
  const [avatarBase64, setAvatarBase64] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user.avatarUrl || null);

  const updateProfile = trpc.users.updateProfile.useMutation({
    onSuccess: () => {
      toast.success("Profile updated!");
      onClose();
    },
    onError: (err) => toast.error(err.message || "Failed to update profile"),
  });

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      setAvatarBase64(base64);
      setAvatarPreview(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    updateProfile.mutate({
      name: name || undefined,
      username: username || undefined,
      bio: bio || undefined,
      website: website || undefined,
      avatarBase64: avatarBase64 || undefined,
    });
  };

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-5">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16">
              <AvatarImage src={avatarPreview || undefined} />
              <AvatarFallback className="text-xl">
                {(user.name || user.username || "U").charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-sm">{user.username || user.name}</p>
              <label className="text-sm text-blue-500 font-semibold cursor-pointer hover:text-blue-600">
                Change profile photo
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name" className="text-sm font-semibold">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
                maxLength={64}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="username" className="text-sm font-semibold">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                maxLength={32}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="bio" className="text-sm font-semibold">Bio</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Bio"
                maxLength={150}
                className="mt-1 resize-none"
                rows={3}
              />
              <p className="text-xs text-muted-foreground text-right mt-1">{bio.length}/150</p>
            </div>
            <div>
              <Label htmlFor="website" className="text-sm font-semibold">Website</Label>
              <Input
                id="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="Website"
                className="mt-1"
              />
            </div>
          </div>

          <Button
            onClick={handleSave}
            disabled={updateProfile.isPending}
            className="w-full"
          >
            {updateProfile.isPending ? "Saving..." : "Submit"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ProfileSkeleton() {
  return (
    <div className="max-w-[935px] mx-auto px-4 py-8">
      <div className="flex items-center gap-8 mb-10">
        <div className="skeleton w-[150px] h-[150px] rounded-full" />
        <div className="flex-1 space-y-4">
          <div className="skeleton h-6 w-32 rounded" />
          <div className="flex gap-8">
            <div className="skeleton h-4 w-16 rounded" />
            <div className="skeleton h-4 w-20 rounded" />
            <div className="skeleton h-4 w-20 rounded" />
          </div>
          <div className="skeleton h-4 w-48 rounded" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="skeleton aspect-square" />
        ))}
      </div>
    </div>
  );
}
