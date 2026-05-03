import { useState, useEffect } from "react";
import {
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileText,
  Play,
} from "lucide-react";
import { useApiConfig } from "@/lib/api-config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const AdminMailPanel = () => {
  const { apiBase } = useApiConfig();
  const [to, setTo] = useState("flutschich@gmail.com");
  const [subject, setSubject] = useState("test- email");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [templates, setTemplates] = useState<string[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  useEffect(() => {
    const fetchTemplates = async () => {
      setLoadingTemplates(true);
      try {
        const res = await fetch(`${apiBase}/mail/templates`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setTemplates(data.templates || []);
        }
      } catch (e) {
        console.error("Failed to fetch templates", e);
      } finally {
        setLoadingTemplates(false);
      }
    };
    fetchTemplates();
  }, [apiBase]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch(`${apiBase}/mail/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, content }),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to send email");

      setMessage({ type: "success", text: "Email queued successfully" });
      setTo("");
      setSubject("");
      setContent("");
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleTestTemplate = async (templateName: string) => {
    if (!to) {
      setMessage({
        type: "error",
        text: "Please enter a 'To' email address first to test templates.",
      });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch(`${apiBase}/mail/template/${templateName}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, template: templateName }),
        credentials: "include",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send test email");
      setMessage({
        type: "success",
        text: `Test email for '${templateName}' queued successfully`,
      });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h2 className="text-lg font-semibold mb-1">Send System Email</h2>
          <p className="text-sm text-muted-foreground">
            Send raw HTML emails to users for testing or announcements.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <form onSubmit={handleSend} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">To</label>
              <Input
                type="email"
                placeholder="user@example.com"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Subject</label>
              <Input
                placeholder="Email subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Content (HTML)</label>
              <Textarea
                placeholder="<h1>Hello</h1><p>This is a test.</p>"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="font-mono text-xs min-h-[200px]"
                required
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full gap-2">
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Send Email
            </Button>
          </form>
        </div>

        {message && (
          <div
            className={`p-4 rounded-lg flex items-center gap-3 ${
              message.type === "success"
                ? "bg-green-500/10 text-green-500"
                : "bg-destructive/10 text-destructive"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <p className="text-sm font-medium">{message.text}</p>
          </div>
        )}

        <div className="border-t border-border pt-6">
          <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Available Templates
          </h3>

          {loadingTemplates ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-3 h-3 animate-spin" /> Loading templates...
            </div>
          ) : templates.length === 0 ? (
            <p className="text-sm text-muted-foreground italic">
              No templates found.
            </p>
          ) : (
            <div className="grid gap-2">
              {templates.map((tpl) => (
                <div
                  key={tpl}
                  className="flex items-center justify-between p-3 rounded-lg border border-border bg-card/50"
                >
                  <span className="text-sm font-mono">{tpl}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1.5 text-xs hover:bg-primary/10 hover:text-primary"
                    onClick={() => handleTestTemplate(tpl)}
                    disabled={loading}
                  >
                    <Play className="w-3 h-3" /> Test
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminMailPanel;
