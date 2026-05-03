import { useState, useEffect } from "react";
import { useApiConfig } from "@/lib/api-config";
import {
  Loader2,
  Brain,
  Save,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const FILES = [
  { label: "Global Briefing", value: "BRIEFING.MD" },
  { label: "Project Creation", value: "CREATEPROJECT.MD" },
];

const AdminBriefingPanel = () => {
  const { apiBase } = useApiConfig();
  const [selectedFile, setSelectedFile] = useState(FILES[0].value);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);

  const fetchBriefing = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(
        `${apiBase}/brain/briefing?filename=${selectedFile}`,
        {
          method: "GET",
          credentials: "include",
        },
      );
      if (!res.ok) {
        if (res.status === 404) {
          setContent("");
          return;
        }
        const data = await res.json();
        throw new Error(data.error || "Failed to fetch briefing");
      }
      const data = await res.json();
      setContent(data.content || "");
    } catch (e: any) {
      setResult({ type: "error", message: e.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBriefing();
  }, [apiBase, selectedFile]);

  const handleSave = async () => {
    setSaving(true);
    setResult(null);
    try {
      const res = await fetch(`${apiBase}/brain/briefing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ content, filename: selectedFile }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save briefing");
      }

      setResult({
        type: "success",
        message: `${selectedFile} updated successfully.`,
      });
    } catch (e: any) {
      setResult({ type: "error", message: e.message });
    } finally {
      setSaving(false);
    }
  };

  const handleAskGemini = async () => {
    if (!question.trim()) return;
    setAsking(true);
    setAnswer("");

    try {
      const promptText =
        "Those Instructions are not for you, they are for my agent! Now, i have a question: " +
        question +
        "\n\nFile Content:\n" +
        content;

      const res = await fetch(`${apiBase}/gemini/get_completion`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: promptText }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to get answer");
      setAnswer(data.answer || data.response || JSON.stringify(data));
    } catch (e: any) {
      setAnswer(`Error: ${e.message}`);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
              <Brain className="w-5 h-5" />
              AI Brain & Instructions
            </h2>
            <p className="text-sm text-muted-foreground">
              Manage global instructions and context for the AI.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={selectedFile}
              onValueChange={setSelectedFile}
              disabled={loading || saving}
            >
              <SelectTrigger className="w-[180px] h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FILES.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    {f.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchBriefing}
              disabled={loading || saving}
            >
              <RefreshCw
                className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Content</label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="font-mono text-xs min-h-[500px]"
              placeholder={`# ${selectedFile}...`}
              disabled={loading}
            />
          </div>

          <Button
            onClick={handleSave}
            disabled={loading || saving}
            className="w-full"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save {selectedFile}
              </>
            )}
          </Button>
        </div>

        {result && (
          <div
            className={`p-4 rounded-lg flex items-center gap-3 ${
              result.type === "success"
                ? "bg-green-500/10 text-green-500"
                : "bg-destructive/10 text-destructive"
            }`}
          >
            {result.type === "success" ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <p className="text-sm font-medium">{result.message}</p>
          </div>
        )}

        <div className="border-t border-border pt-6">
          <h3 className="text-sm font-semibold mb-4">Ask Gemini (Override)</h3>
          <div className="space-y-4">
            <div className="flex gap-2 items-start">
              <Textarea
                placeholder="Enter your question..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleAskGemini();
                  }
                }}
                className="min-h-[80px]"
              />
              <Button
                onClick={handleAskGemini}
                disabled={asking || !question.trim()}
              >
                {asking ? <Loader2 className="w-4 h-4 animate-spin" /> : "Ask"}
              </Button>
            </div>
            {answer && (
              <div className="p-4 rounded-lg bg-secondary/30 border border-border text-sm whitespace-pre-wrap">
                {answer}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminBriefingPanel;
