import { useState, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ImagePlus, X, ChevronLeft, ChevronRight } from "lucide-react";

interface CreatePostModalProps {
  onClose: () => void;
}

const FILTERS = [
  { name: "Normal", class: "filter-none" },
  { name: "Clarendon", class: "filter-clarendon" },
  { name: "Gingham", class: "filter-gingham" },
  { name: "Moon", class: "filter-moon" },
  { name: "Lark", class: "filter-lark" },
  { name: "Reyes", class: "filter-reyes" },
  { name: "Juno", class: "filter-juno" },
  { name: "Slumber", class: "filter-slumber" },
  { name: "Crema", class: "filter-crema" },
  { name: "Ludwig", class: "filter-ludwig" },
  { name: "Aden", class: "filter-aden" },
  { name: "Perpetua", class: "filter-perpetua" },
];

type Step = "upload" | "filter" | "caption";

export default function CreatePostModal({ onClose }: CreatePostModalProps) {
  const [step, setStep] = useState<Step>("upload");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState("filter-none");
  const [caption, setCaption] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();

  const createPost = trpc.posts.create.useMutation({
    onSuccess: () => {
      toast.success("Post shared!");
      utils.posts.getFeed.invalidate();
      onClose();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to share post");
    },
  });

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageBase64(ev.target?.result as string);
      setStep("filter");
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageBase64(ev.target?.result as string);
      setStep("filter");
    };
    reader.readAsDataURL(file);
  }, []);

  const handleShare = () => {
    if (!imageBase64) return;
    const filterName = selectedFilter.replace("filter-", "");
    createPost.mutate({ imageBase64, caption, filter: filterName });
  };

  const stepTitle = step === "upload" ? "Create new post" : step === "filter" ? "Edit" : "Create new post";

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[900px] p-0 overflow-hidden gap-0 rounded-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          {step !== "upload" && (
            <button
              onClick={() => setStep(step === "caption" ? "filter" : "upload")}
              className="p-1 hover:opacity-70 transition-opacity"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}
          {step === "upload" && <div />}
          <DialogTitle className="text-sm font-semibold">{stepTitle}</DialogTitle>
          {step === "upload" ? (
            <div />
          ) : step === "filter" ? (
            <button
              onClick={() => setStep("caption")}
              className="text-sm font-semibold text-blue-500 hover:text-blue-600 transition-colors"
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleShare}
              disabled={createPost.isPending}
              className="text-sm font-semibold text-blue-500 hover:text-blue-600 transition-colors disabled:opacity-50"
            >
              {createPost.isPending ? "Sharing..." : "Share"}
            </button>
          )}
        </div>

        {/* Body */}
        {step === "upload" && (
          <div
            className="flex flex-col items-center justify-center h-[500px] cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center">
                <ImagePlus className="w-8 h-8 text-muted-foreground" />
              </div>
              <div className="text-center">
                <p className="text-xl font-light">Drag photos and videos here</p>
                <p className="text-sm text-muted-foreground mt-1">or click to select from your device</p>
              </div>
              <Button
                variant="default"
                className="mt-2"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Select from computer
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        )}

        {step === "filter" && imageBase64 && (
          <div className="flex flex-col md:flex-row h-[500px]">
            <div className="flex-1 bg-black flex items-center justify-center overflow-hidden">
              <img
                src={imageBase64}
                alt="Preview"
                className={`max-h-full max-w-full object-contain ${selectedFilter}`}
              />
            </div>
            <div className="md:w-[280px] border-l border-border overflow-y-auto">
              <div className="p-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Filters</p>
                <div className="grid grid-cols-3 gap-2">
                  {FILTERS.map((filter) => (
                    <button
                      key={filter.class}
                      onClick={() => setSelectedFilter(filter.class)}
                      className={`flex flex-col items-center gap-1 p-1 rounded-lg transition-all ${
                        selectedFilter === filter.class ? "ring-2 ring-blue-500" : ""
                      }`}
                    >
                      <div className="w-full aspect-square overflow-hidden rounded-md">
                        <img
                          src={imageBase64}
                          alt={filter.name}
                          className={`w-full h-full object-cover ${filter.class}`}
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground">{filter.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === "caption" && imageBase64 && (
          <div className="flex flex-col md:flex-row h-[500px]">
            <div className="flex-1 bg-black flex items-center justify-center overflow-hidden">
              <img
                src={imageBase64}
                alt="Preview"
                className={`max-h-full max-w-full object-contain ${selectedFilter}`}
              />
            </div>
            <div className="md:w-[340px] border-l border-border flex flex-col p-4 gap-4">
              <Textarea
                placeholder="Write a caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={2200}
                className="resize-none border-none shadow-none focus-visible:ring-0 text-sm p-0 min-h-[120px]"
              />
              <div className="text-xs text-muted-foreground text-right">{caption.length}/2,200</div>
              <div className="border-t border-border pt-3">
                <p className="text-xs text-muted-foreground">
                  Use <span className="font-medium">#hashtags</span> to reach more people
                </p>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
