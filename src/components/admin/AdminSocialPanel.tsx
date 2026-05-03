import { useState } from "react";
import { useApiConfig } from "@/lib/api-config";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Send, Loader2 } from "lucide-react";

const AdminSocialPanel = () => {
  const { apiBase } = useApiConfig();
  const [content, setContent] = useState("");
  const [platforms, setPlatforms] = useState<string[]>(["twitter"]);
  const [loading, setLoading] = useState(false);

  const togglePlatform = (platform: string) => {
    setPlatforms((prev) =>
      prev.includes(platform)
        ? prev.filter((p) => p !== platform)
        : [...prev, platform],
    );
  };

  const handlePost = async () => {
    if (!content.trim() || platforms.length === 0) {
      toast({
        title: "Error",
        description: "Please enter content and select at least one platform.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/social/post`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, platforms }),
        credentials: "include",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to post");

      toast({
        title: "Success",
        description: "Successfully broadcasted post!",
      });
      setContent("");
    } catch (e: any) {
      toast({
        title: "Post Failed",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-auto p-6 bg-muted/30">
      <div className="max-w-2xl mx-auto bg-card border border-border rounded-lg p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4 text-foreground">
          Social Media Broadcaster
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-muted-foreground">
              Post Content
            </label>
            <textarea
              className="w-full min-h-[150px] p-3 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
              placeholder="What's happening?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-muted-foreground">
              Platforms
            </label>
            <div className="flex gap-3">
              {["twitter", "linkedin", "facebook", "instagram"].map(
                (platform) => (
                  <label
                    key={platform}
                    className="flex items-center gap-2 cursor-pointer bg-secondary/50 px-3 py-2 rounded border border-border hover:bg-secondary transition-colors"
                  >
                    <input
                      type="checkbox"
                      className="rounded border-border text-primary focus:ring-primary"
                      checked={platforms.includes(platform)}
                      onChange={() => togglePlatform(platform)}
                    />
                    <span className="text-sm capitalize text-foreground">
                      {platform}
                    </span>
                  </label>
                ),
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-border flex justify-end">
            <Button onClick={handlePost} disabled={loading || !content.trim()}>
              {loading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Send className="w-4 h-4 mr-2" />
              )}
              Broadcast Post
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSocialPanel;
