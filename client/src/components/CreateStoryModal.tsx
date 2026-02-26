import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";

interface CreateStoryModalProps {
  onClose: () => void;
}

export default function CreateStoryModal({ onClose }: CreateStoryModalProps) {
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();

  const createStory = trpc.stories.create.useMutation({
    onSuccess: () => {
      toast.success("Story added!");
      utils.stories.getFeed.invalidate();
      onClose();
    },
    onError: (err) => toast.error(err.message || "Failed to add story"),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setImageBase64(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleShare = () => {
    if (!imageBase64) return;
    createStory.mutate({ imageBase64, caption: caption || undefined });
  };

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add to Your Story</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {imageBase64 ? (
            <div className="relative aspect-[9/16] max-h-[400px] overflow-hidden rounded-xl bg-black">
              <img src={imageBase64} alt="Story preview" className="w-full h-full object-contain" />
            </div>
          ) : (
            <div
              className="aspect-[9/16] max-h-[300px] border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-secondary transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus className="w-10 h-10 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">Click to select a photo</p>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
          {imageBase64 && (
            <>
              <Input
                placeholder="Add a caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={200}
              />
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setImageBase64(null)} className="flex-1">
                  Change photo
                </Button>
                <Button
                  onClick={handleShare}
                  disabled={createStory.isPending}
                  className="flex-1"
                >
                  {createStory.isPending ? "Sharing..." : "Share to Story"}
                </Button>
              </div>
            </>
          )}
          {!imageBase64 && (
            <Button onClick={() => fileInputRef.current?.click()}>Select Photo</Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
