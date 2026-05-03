import { useState, useEffect, useCallback } from "react";
import { useApiConfig } from "@/lib/api-config";
import { toast } from "@/hooks/use-toast";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProjectNotesProps {
  projectId: string;
}

export default function ProjectNotes({ projectId }: ProjectNotesProps) {
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { apiBase } = useApiConfig();

  const fetchNotes = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/notes/${projectId}`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || "");
      } else {
        console.error("Failed to fetch notes");
      }
    } catch (error) {
      console.error("Error fetching notes:", error);
    } finally {
      setLoading(false);
    }
  }, [apiBase, projectId]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const saveNotes = async () => {
    if (!projectId) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/api/notes/${projectId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ notes }),
      });
      if (res.ok) {
        toast({
          title: "Notes Saved",
          description: "Project notes have been successfully updated.",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to save notes.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Network error while saving notes.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background p-4 gap-4 animate-in fade-in duration-200">
      <div className="flex items-center justify-between shrink-0">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          Project Notes
        </h2>
        <Button onClick={saveNotes} disabled={saving} size="sm" className="gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save
        </Button>
      </div>
      <p className="text-sm text-muted-foreground shrink-0">
        These notes are synced in real-time. Anyone sharing this project can view and edit them.
      </p>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Write your project notes, to-dos, or ideas here..."
        className="flex-1 w-full p-4 rounded-md border border-border bg-muted/30 focus:outline-none focus:ring-1 focus:ring-primary resize-none font-mono text-sm leading-relaxed"
      />
    </div>
  );
}