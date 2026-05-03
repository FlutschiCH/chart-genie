import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApiConfig } from "@/lib/api-config";
import { toast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface ProjectSettingsDialogProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectSettingsDialog({
  projectId,
  open,
  onOpenChange,
}: ProjectSettingsDialogProps) {
  const { apiBase } = useApiConfig();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<Record<string, any>>({
    frontend_root: "/",
    framework: "vite",
  });

  useEffect(() => {
    if (open && projectId) {
      fetchSettings();
    }
  }, [open, projectId]);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/projects/${projectId}/settings`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          setSettings(data.settings);
        }
      }
    } catch (e) {
      console.error("Failed to fetch settings", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/projects/${projectId}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
        credentials: "include",
      });
      if (res.ok) {
        toast({
          title: "Success",
          description: "Project settings saved successfully.",
        });
        onOpenChange(false);
      } else {
        const data = await res.json();
        toast({
          title: "Error",
          description: data.error || "Failed to save settings.",
          variant: "destructive",
        });
      }
    } catch (e) {
      toast({
        title: "Error",
        description: "A network error occurred while saving.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Project Settings</DialogTitle>
          <DialogDescription>
            Configure advanced settings for your project's environment.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="frontendRoot" className="text-right text-sm">
                Frontend Root
              </Label>
              <Input
                id="frontendRoot"
                value={settings.frontend_root || ""}
                onChange={(e) =>
                  setSettings({ ...settings, frontend_root: e.target.value })
                }
                className="col-span-3 text-sm"
                placeholder="e.g. / or /frontend"
              />
              <p className="col-span-4 text-xs text-muted-foreground text-right">
                The directory where your React app lives (relative to repo root). Defaults to `/`.
              </p>

              <div className="col-span-4 h-px bg-border my-2" />

              <Label htmlFor="framework" className="text-right text-sm">
                Vercel Framework
              </Label>
              <Input
                id="framework"
                value={settings.framework || ""}
                onChange={(e) =>
                  setSettings({ ...settings, framework: e.target.value })
                }
                className="col-span-3 text-sm"
                placeholder="e.g. vite, nextjs, react"
              />
              <p className="col-span-4 text-xs text-muted-foreground text-right">
                The framework preset for Vercel deployments. See Vercel docs for options.
              </p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={loading || saving}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}