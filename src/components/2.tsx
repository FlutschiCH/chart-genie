import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Code,
  MessageSquare,
  Sparkles,
  X,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Copy,
  Volume2,
  Plus,
  History,
  Loader2,
  Bot,
  GitCommit,
  Info,
  Search,
  Square,
  ListPlus,
  MousePointerClick,
} from "lucide-react";
import {
  UploadedFile,
  createUploadedFiles,
  buildUploadFormData,
} from "@/components/FileUpload";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useApiConfig } from "@/lib/api-config";
import { useAuth } from "@/lib/auth";
import ReactMarkdown from "react-markdown";
import { DetailedChatInfo } from "@/components/DetailedChatInfo";
import { AiSuggestionsBox } from "@/components/AiSuggestionsBox";

export type Mode = "chat" | "code";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode: Mode;
  timestamp: Date;
  isFinalAnswer?: boolean;
  images?: string[];
}

interface ChatSummary {
  id: string;
  title?: string;
  created_at?: string;
}

interface BuilderChatProps {
  projectId?: string;
  userId?: string;
  urlChatId?: string;
  onChatIdChange?: (chatId: string | null) => void;
  initialPrompt?: string | null;
  onReloadPreview?: () => void;
  currentRoute?: string;
}

// Helper to force ReactMarkdown to respect single newlines as line breaks
const formatMarkdown = (text: string) => {
  if (!text) return "";
  const parts = text.split(/(```[\s\S]*?```)/g);
  return parts
    .map((part, i) => {
      if (i % 2 === 0) {
        // Fix missing space after hashes for headings (e.g., "###Title" -> "### Title")
        let formatted = part.replace(/^(#{1,6})(?=[^\s#])/gm, "$1 ");
        // Ensure headings have a blank line before them so they parse correctly as block elements
        formatted = formatted.replace(/([^\n])\n(#{1,6}\s)/g, "$1\n\n$2");
        // Add double space for hard line breaks everywhere else
        return formatted.replace(/\n/g, "  \n");
      }
      return part;
    })
    .join("");
};

const AgentJsonCard = ({
  data,
  showInternals = false,
}: {
  data: Record<string, any>;
  showInternals?: boolean;
}) => {
  const [expanded, setExpanded] = React.useState(false);
  const debugFields = Object.entries(data).filter(
    ([key]) =>
      ![
        "finalAnswer",
        "response",
        "thinking",
        "observation",
        "status",
        "suggestions",
      ].includes(key),
  );

  return (
    <div className="space-y-1.5 flex flex-col w-full">
      {data.shortThinking && !data.finalAnswer && (
        <div className="text-xs leading-relaxed text-foreground/90 [&_p]:whitespace-pre-wrap [&_li]:whitespace-pre-wrap [&_h1]:text-base [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2 [&_h2]:text-sm [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-xs [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-primary">
          <ReactMarkdown>{formatMarkdown(data.shortThinking)}</ReactMarkdown>
        </div>
      )}
      {data.finalAnswer && (
        <div className="text-xs leading-relaxed text-foreground/90 [&_p]:whitespace-pre-wrap [&_li]:whitespace-pre-wrap [&_h1]:text-base [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2 [&_h2]:text-sm [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-xs [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-primary">
          <ReactMarkdown>
            {formatMarkdown(data.finalAnswer.replace(/✨/g, "").trim())}
          </ReactMarkdown>
        </div>
      )}
      {showInternals && debugFields.length > 0 && (
        <div className="mt-2 border border-border/60 bg-background/50 rounded-md overflow-hidden">
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full flex items-center gap-1.5 px-2.5 py-2 text-[10px] font-mono text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-ghost-hover-bg)] transition-colors"
          >
            {expanded ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronRight className="w-3 h-3" />
            )}
            Agent Internals {data.status ? `(${data.status})` : ""}
          </button>
          {expanded && (
            <div className="px-2.5 pb-2 pt-1 space-y-2 border-t border-border/50">
              {debugFields.map(([key, value]) => (
                <div key={key} className="space-y-1">
                  <span className="text-[10px] font-mono font-semibold text-primary/70 uppercase">
                    {key}
                  </span>
                  <div className="bg-muted/30 border border-border/50 rounded p-1.5 text-[10px] text-muted-foreground whitespace-pre-wrap overflow-x-auto">
                    {typeof value === "string"
                      ? value
                      : JSON.stringify(value, null, 2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const AGENT_KEYS = [
  "finalAnswer",
  "response",
  "thinking",
  "plan",
  "observation",
  "suggestions",
];

const AssistantContent = ({
  content,
  showInternals = false,
}: {
  content: string;
  showInternals?: boolean;
}) => {
  const segments = React.useMemo(() => {
    // Fast-path: if entire content is agent-like JSON, render directly
    try {
      const whole = JSON.parse(content);
      if (
        whole &&
        typeof whole === "object" &&
        !Array.isArray(whole) &&
        AGENT_KEYS.some((k) => k in whole)
      ) {
        return [{ type: "agent-json" as const, value: JSON.stringify(whole) }];
      }
    } catch {
      /* not whole-message JSON */
    }

    const result: { type: "text" | "agent-json" | "json"; value: string }[] =
      [];
    const jsonRegex = new RegExp(
      "(\\{[\\s\\S]*?\\n\\}|\\[[\\s\\S]*?\\n\\])",
      "g",
    );
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = jsonRegex.exec(content)) !== null) {
      try {
        const parsed = JSON.parse(match[1]);
        if (lastIndex < match.index) {
          result.push({
            type: "text",
            value: content.slice(lastIndex, match.index),
          });
        }
        const isAgent =
          parsed &&
          typeof parsed === "object" &&
          !Array.isArray(parsed) &&
          AGENT_KEYS.some((k) => k in parsed);
        result.push({
          type: isAgent ? "agent-json" : "json",
          value: isAgent
            ? JSON.stringify(parsed)
            : JSON.stringify(parsed, null, 2),
        });
        lastIndex = match.index + match[1].length;
      } catch {
        // Not valid JSON
      }
    }
    if (lastIndex < content.length) {
      result.push({ type: "text", value: content.slice(lastIndex) });
    }
    return result.length > 0
      ? result
      : [{ type: "text" as const, value: content }];
  }, [content]);

  return (
    <>
      {segments.map((seg, i) =>
        seg.type === "agent-json" ? (
          <AgentJsonCard
            key={i}
            data={JSON.parse(seg.value)}
            showInternals={showInternals}
          />
        ) : seg.type === "json" ? (
          <pre
            key={i}
            className="bg-background border border-border rounded-md p-2 text-[10px] overflow-x-auto whitespace-pre"
          >
            <code>{seg.value}</code>
          </pre>
        ) : (
          <ReactMarkdown key={i}>{formatMarkdown(seg.value)}</ReactMarkdown>
        ),
      )}
    </>
  );
};

const suggestedPrompts = [
  "rename 'Build & Chat' to 'Chat & Build'",
  "rename 'Chat & Build' to 'Build & Chat'",
  "rename 'Online EMDR Therapy' to 'New Version EMDR Therapy'",
  "rename 'New Version EMDR Therapy' to 'Online EMDR Therapy'",
];

const BuilderChat = ({
  projectId,
  userId,
  urlChatId,
  onChatIdChange,
  initialPrompt,
  onReloadPreview,
  currentRoute,
}: BuilderChatProps) => {
  const { apiBase } = useApiConfig();
  const { user: authUser } = useAuth();
  const isAdmin = authUser?.role === "admin";
  const [mode, setMode] = useState<Mode>(
    () => (localStorage.getItem("cobuild_chat_mode") as Mode) || "chat",
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState(initialPrompt || "");
  // isRecording state removed — VoiceInput manages its own state
  const [isStreaming, setIsStreaming] = useState(false);
  const [messageQueue, setMessageQueue] = useState<
    { text: string; mode: Mode }[]
  >([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [chatList, setChatList] = useState<ChatSummary[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [loadingChats, setLoadingChats] = useState(false);
  const [showGitHistory, setShowGitHistory] = useState(false);
  const [gitCommits, setGitCommits] = useState<any[]>([]);
  const [loadingGit, setLoadingGit] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [tokenCount, setTokenCount] = useState<string | null>(null);
  const [attachedFiles, setAttachedFiles] = useState<UploadedFile[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [isVisualEdit, setIsVisualEdit] = useState(false);
  const voiceInputRef = useRef<{ stopRecording: () => void }>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const modelDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("cobuild_chat_mode", mode);
  }, [mode]);

  // Load queue on mount / chat change
  useEffect(() => {
    if (!chatId) {
      setMessageQueue([]);
      return;
    }
    const saved = localStorage.getItem(`cobuild_queue_${chatId}`);
    if (saved) {
      try {
        setMessageQueue(JSON.parse(saved));
      } catch (e) {}
    } else {
      setMessageQueue([]);
    }
  }, [chatId]);

  // Save queue on change
  useEffect(() => {
    if (chatId) {
      if (messageQueue.length > 0) {
        localStorage.setItem(
          `cobuild_queue_${chatId}`,
          JSON.stringify(messageQueue),
        );
      } else {
        localStorage.removeItem(`cobuild_queue_${chatId}`);
      }
    }
  }, [messageQueue, chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  }, [input]);

  // Fetch available models
  useEffect(() => {
    const fetchModels = async () => {
      try {
        const res = await fetch(`${apiBase}/web/models`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data.models) ? data.models : [];
          setModels(list);
          if (list.length > 0 && !selectedModel) {
            const saved = localStorage.getItem("cobuild_last_model");
            setSelectedModel(saved && list.includes(saved) ? saved : list[0]);
          }
        }
      } catch (e) {
        console.error("[Chat] Failed to fetch models:", e);
      }
    };
    fetchModels();
  }, [apiBase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Close model dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        modelDropdownRef.current &&
        !modelDropdownRef.current.contains(e.target as Node)
      ) {
        setShowModelDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Listen for "send-to-ai" events from WebBuilder
  useEffect(() => {
    const handleSendToAi = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        setInput((prev) =>
          prev ? prev + "\n\n" + customEvent.detail : customEvent.detail,
        );
        setMode("code");
      }
    };
    
    // Intercept messages directly from the injected preview iframe
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === "send-to-ai" && e.data?.detail) {
        setInput((prev) =>
          prev ? prev + "\n\n" + e.data.detail : e.data.detail,
        );
        setMode("code");
      }
    };

    window.addEventListener("send-to-ai", handleSendToAi);
    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("send-to-ai", handleSendToAi);
      window.removeEventListener("message", handleMessage);
    };
  }, []);

  // Helper to update chatId both locally and in URL
  const updateChatId = useCallback(
    (id: string | null) => {
      setChatId(id);
      onChatIdChange?.(id);
    },
    [onChatIdChange],
  );

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!e.clipboardData) return;
    const items = e.clipboardData.items;
    const files: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === "file" && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          files.push(file);
        }
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      const uploaded = await createUploadedFiles(files);
      setAttachedFiles((prev) => [...prev, ...uploaded]);
    }
  };

  const toggleVisualEdit = () => {
    const newState = !isVisualEdit;
    setIsVisualEdit(newState);
    document.querySelectorAll("iframe").forEach((iframe) => {
      iframe.contentWindow?.postMessage({ type: "TOGGLE_VISUAL_EDIT", active: newState }, "*");
    });
  };

  // Reset when project changes
  useEffect(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setMessages([]);
    setChatId(null);
    setChatList([]);
    setShowHistory(false);
    setShowGitHistory(false);
    setMessageQueue([]);
  }, [projectId]);

  // Load chat from URL on mount or when urlChatId changes
  useEffect(() => {
    if (urlChatId && urlChatId !== chatId && projectId) {
      loadChat(urlChatId);
    }
  }, [urlChatId, projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchChatList = useCallback(async () => {
    if (!projectId) return;
    setLoadingChats(true);
    try {
      const res = await fetch(`${apiBase}/web/list`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ projectId }),
      });
      if (res.ok) {
        const data = await res.json();
        setChatList(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error("Failed to fetch chats:", e);
    } finally {
      setLoadingChats(false);
    }
  }, [apiBase, projectId]);

  const loadChat = async (id: string) => {
    try {
      const res = await fetch(`${apiBase}/web/${id}`, {
        credentials: "include",
      });
      if (!res.ok) return;
      const data = await res.json();
      const msgs: ChatMessage[] = (data.messages || [])
        .filter((m: any) => m.role === "user" || m.role === "assistant")
        .map((m: any, i: number) => {
          let content = m.content;
          let isFinalAnswer = false;
          if (m.role === "assistant") {
            try {
              const inner = JSON.parse(content);
              if (
                inner &&
                typeof inner === "object" &&
                ("finalAnswer" in inner ||
                  "response" in inner ||
                  "thinking" in inner ||
                  "observation" in inner)
              ) {
                const { observation, ...rest } = inner;
                const hasFinal = !!(
                  inner.finalAnswer && inner.finalAnswer.trim()
                );
                const hasResponse = !!(inner.response && inner.response.trim());
                if (!hasFinal && !hasResponse) return null;
                isFinalAnswer = hasFinal;
                content = JSON.stringify(rest, null, 2);
              }
            } catch {
              /* not JSON, keep as-is */
            }
          }
          return {
            id: `${id}-${i}`,
            role: m.role,
            content,
            mode: "chat" as Mode,
            timestamp: new Date(),
            isFinalAnswer,
            images: m.images_base64 || [],
          };
        })
        .filter(Boolean) as ChatMessage[];
      setMessages(msgs);
      updateChatId(id);
      setShowHistory(false);
    } catch (e) {
      console.error("Failed to load chat:", e);
    }
  };

  const createNewChat = async () => {
    if (!projectId) return null;
    try {
      const res = await fetch(`${apiBase}/web/new`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ projectId }),
      });
      if (!res.ok) {
        console.error("[Chat] Failed to create chat, status:", res.status);
        return null;
      }
      const data = await res.json();
      const newId = data.chatId || data.id || data.chat_id;
      updateChatId(newId);
      return newId;
    } catch (e) {
      console.error("[Chat] Failed to create chat:", e);
      return null;
    }
  };

  // Process queue when stream finishes
  useEffect(() => {
    if (!isStreaming && messageQueue.length > 0 && projectId) {
      const timer = setTimeout(() => {
        const nextMsg = messageQueue[0];
        setMessageQueue((prev) => prev.slice(1));
        sendMessage(nextMsg);
      }, 100);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStreaming]);

  const sendMessage = async (queuedMsg?: { text: string; mode: Mode }) => {
    const isFromQueue = queuedMsg && typeof queuedMsg.text === "string";
    const textToSend = isFromQueue ? queuedMsg.text : input.trim();
    const modeToSend = isFromQueue ? queuedMsg.mode : mode;
    const filesToSend = isFromQueue ? [] : [...attachedFiles];

    if ((!textToSend && filesToSend.length === 0) || !projectId) return;

    if (isStreaming) {
      if (!isFromQueue && textToSend) {
        setMessageQueue((prev) => [
          ...prev,
          { text: textToSend, mode: modeToSend },
        ]);
        setInput("");
        setAttachedFiles([]);
      }
      return;
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: textToSend,
      mode: modeToSend,
      timestamp: new Date(),
      images: filesToSend.map((f) => f.preview).filter(Boolean) as string[],
    };
    setMessages((prev) => [...prev, userMsg]);
    const userText = textToSend;

    if (!isFromQueue) {
      setInput("");
      setAttachedFiles([]);
    }

    // Ensure we have a chat ID
    let activeChatId = chatId;
    if (!activeChatId) {
      activeChatId = await createNewChat();
      if (!activeChatId) return;
    }

    setIsStreaming(true);

    // Create a placeholder for the assistant response
    const assistantId = (Date.now() + 1).toString();
    setMessages((prev) => [
      ...prev,
      {
        id: assistantId,
        role: "assistant",
        content: "",
        mode,
        timestamp: new Date(),
      },
    ]);

    try {
      const abort = new AbortController();
      abortRef.current = abort;

      const hasFiles = filesToSend.length > 0;

      let fetchOptions: RequestInit;

      if (hasFiles) {
        // Use FormData for file uploads
        const formData = buildUploadFormData(filesToSend, {
          projectId,
          userId,
          userMessage: userText,
          chatId: activeChatId,
          mode,
          modelProvider: "gemini",
          model: selectedModel || undefined,
          currentRoute,
        });
        fetchOptions = {
          method: "POST",
          credentials: "include",
          signal: abort.signal,
          body: formData,
          // No Content-Type header — browser sets multipart boundary automatically
        };
      } else {
        const payload = {
          projectId,
          userId,
          userMessage: userText,
          chatId: activeChatId,
          mode: modeToSend,
          modelProvider: "gemini",
          model: selectedModel || undefined,
          currentRoute,
        };
        fetchOptions = {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          signal: abort.signal,
          body: JSON.stringify(payload),
        };
      }

      const res = await fetch(`${apiBase}/web/`, fetchOptions);

      if (!res.ok || !res.body) {
        let errMsg = `Stream failed (HTTP ${res.status})`;
        let errDetails = "";
        try {
          const errData = await res.json();
          errMsg = errData.error || errData.message || errMsg;
          errDetails = JSON.stringify(errData);
        } catch {
          if (res.status === 401 || res.status === 403) errMsg = "Unauthorized - Please try to Login again";
        }

        const error = new Error(errMsg);
        (error as any).status = res.status;
        (error as any).details = errDetails;
        throw error;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        let currentEventType = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            currentEventType = line.slice(7).trim();
            continue;
          }
          if (line.startsWith("data: ")) {
            const raw = line.slice(6);
            try {
              const parsed = JSON.parse(raw);
              if (isAdmin) {
                if (parsed?.type === "ai_response") {
                  console.groupCollapsed(
                    `%c[SSE] ai_response`,
                    "color:#22d3ee;font-weight:bold",
                  );
                  try {
                    const inner = JSON.parse(parsed.message);
                    console.log("%cAgent JSON:", "color:#a78bfa", inner);
                    if (inner.thinking)
                      console.log(
                        "%cThinking:",
                        "color:#facc15",
                        inner.thinking,
                      );
                    if (inner.plan)
                      console.log("%cPlan:", "color:#fb923c", inner.plan);
                    if (inner.actions)
                      console.log("%cActions:", "color:#f472b6", inner.actions);
                    if (inner.response)
                      console.log(
                        "%cResponse:",
                        "color:#34d399",
                        inner.response,
                      );
                    if (inner.finalAnswer)
                      console.log(
                        "%cFinal Answer:",
                        "color:#4ade80;font-weight:bold",
                        inner.finalAnswer,
                      );
                    if (inner.status)
                      console.log("%cStatus:", "color:#94a3b8", inner.status);
                  } catch {
                    console.log("Message:", parsed.message);
                  }
                  console.groupEnd();
                } else {
                  console.log(
                    `[SSE] event=${currentEventType || "message"}`,
                    parsed,
                  );
                }
              }

              // Token count – extract just the number
              if (parsed?.type === "token_count" && parsed?.token != null) {
                setTokenCount(String(parsed.token));
              }

              if (currentEventType === "reload_preview") {
                onReloadPreview?.();
              }

              if (
                currentEventType === "play_sound" ||
                parsed?.type === "play_sound"
              ) {
                window.dispatchEvent(
                  new CustomEvent("play-notification", {
                    detail: { sound: parsed?.sound },
                  }),
                );
              }

              // Thinking state
              if (parsed?.state === "thinking") {
                setIsThinking(true);
              }

              // Only show ai_response messages in the chat
              if (parsed?.type === "ai_response" && parsed?.message) {
                // Detect agent JSON payloads sent as message text
                let textToAppend = parsed.message;
                let isFinal = false;
                try {
                  const inner = JSON.parse(parsed.message);
                  if (
                    inner &&
                    typeof inner === "object" &&
                    ("finalAnswer" in inner ||
                      "thinking" in inner ||
                      "plan" in inner ||
                      "observation" in inner)
                  ) {
                    if (inner.finalAnswer && inner.finalAnswer.trim()) {
                      isFinal = true;
                    }

                    if (
                      !inner.response?.trim() &&
                      !inner.finalAnswer?.trim() &&
                      !inner.thinking?.trim()
                    ) {
                      continue;
                    }
                  }
                } catch {
                  // Not JSON, use as-is
                  isFinal = true;
                }
                setIsThinking(false);
                if (isFinal) {
                  // Final answer – new bubble with green styling
                  const newId = `${assistantId}-final-${Date.now()}`;
                  setMessages((prev) => [
                    ...prev.filter(
                      (m) => !(m.id === assistantId && !m.content),
                    ),
                    {
                      id: newId,
                      role: "assistant" as const,
                      content: textToAppend,
                      mode,
                      timestamp: new Date(),
                      isFinalAnswer: true,
                    },
                  ]);
                } else {
                  // Intermediate response – create a new bubble, then start thinking for next
                  const newId = `${assistantId}-${Date.now()}`;
                  setMessages((prev) => [
                    ...prev.filter(
                      (m) => !(m.id === assistantId && !m.content),
                    ),
                    {
                      id: newId,
                      role: "assistant" as const,
                      content: textToAppend,
                      mode,
                      timestamp: new Date(),
                    },
                  ]);
                  setIsThinking(true);
                }
              }

              // Full response replacement
              if (parsed?.type === "ai_response" && parsed?.full_response) {
                let fullText = parsed.full_response;
                try {
                  const inner = JSON.parse(parsed.full_response);
                  if (
                    inner &&
                    typeof inner === "object" &&
                    ("finalAnswer" in inner ||
                      "thinking" in inner ||
                      "observation" in inner)
                  ) {
                    // Leave as raw JSON to be rendered natively by AgentJsonCard
                  }
                } catch {
                  // Not JSON, use as-is
                }
                if (fullText) {
                  setIsThinking(false);
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantId ? { ...m, content: fullText } : m,
                    ),
                  );
                }
              }

              // Chat ID updated
              if (parsed?.newChatId) {
                setChatId(parsed.newChatId);
                onChatIdChange?.(parsed.newChatId);
              }

              // Title updated
              if (parsed?.title) {
                // Could update chat list title here
              }
            } catch {
              // not JSON, skip
            }
          }
        }
      }
    } catch (e: any) {
      if (e.name !== "AbortError") {
        console.error("Chat stream error:", e);

        let errorMessage = "Sorry, something went wrong. Please try again.";
        const errStr = e.message || String(e);
        
        if (errStr.includes("Unauthorized") || errStr.includes("401") || errStr.includes("403") || errStr.includes("invalid token")) {
          errorMessage = "Authentication error: Your session may have expired. Please try logging out and logging back in.";
        } else if (errStr.includes("Failed to fetch") || errStr.includes("NetworkError")) {
          errorMessage = "Network error: Please check your internet connection or ensure the server is reachable.";
        } else {
          errorMessage = `An unexpected error occurred: ${errStr}. If this issue persists, please contact support on Discord.`;
        }

        // Fire-and-forget error log to the backend
        try {
          fetch(`${apiBase}/log/client_error`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              error: errStr,
              details: e.details || null,
              status: e.status || null,
              projectId,
              userId,
              chatId: activeChatId,
              route: currentRoute,
              userAgent: navigator.userAgent,
            }),
          }).catch(() => {}); // Intentionally swallowing errors to prevent UX issues
        } catch (logErr) {}

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content:
                    m.content || errorMessage,
                }
              : m,
          ),
        );
      }
      if (e.name === "AbortError") {
        // Filter out empty placeholder if stopped immediately
        setMessages((prev) => prev.filter((m) => !(m.id === assistantId && !m.content)));
      }
    } finally {
      setIsStreaming(false);
      setIsThinking(false);
      abortRef.current = null;
    }
  };

  // toggleRecording removed — VoiceInput handles recording

  const startNewChat = () => {
    setMessages([]);
    updateChatId(null);
    setShowHistory(false);
    setShowGitHistory(false);
    setShowFullHistory(false);
  };

  const handleShowHistory = () => {
    setShowHistory(!showHistory);
    setShowGitHistory(false);
    setHistorySearch("");
    if (!showHistory) fetchChatList();
  };

  const fetchGitHistory = useCallback(async () => {
    if (!projectId) return;
    setLoadingGit(true);
    try {
      const res = await fetch(`${apiBase}/git/project_commits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ projectId }),
      });
      if (res.ok) {
        const data = await res.json();
        setGitCommits(Array.isArray(data.commits) ? data.commits : []);
      }
    } catch (e) {
      console.error("Failed to fetch git commits:", e);
    } finally {
      setLoadingGit(false);
    }
  }, [apiBase, projectId]);

  const handleShowGitHistory = () => {
    setShowGitHistory(!showGitHistory);
    setShowHistory(false);
    if (!showGitHistory) fetchGitHistory();
  };

  const handleRevertToCommit = async (commitHash: string) => {
    if (!projectId) return;
    if (
      !window.confirm(
        "Are you sure you want to revert to this commit? All subsequent changes will be lost.",
      )
    )
      return;

    setLoadingGit(true);
    try {
      const res = await fetch(`${apiBase}/git/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ projectId, commitHash }),
      });
      if (res.ok) {
        toast({ title: "Success", description: "Reverted successfully." });
        fetchGitHistory();
        onReloadPreview?.();
      } else {
        const data = await res.json();
        toast({
          title: "Error",
          description: data.error || "Failed to revert",
          variant: "destructive",
        });
      }
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoadingGit(false);
    }
  };

  const renderMessageContent = (
    msg: ChatMessage,
    isDetailed: boolean = false,
  ) => {
    // Clean up the backend's hidden systemic note out of the visual frontend
    const displayContent = msg.content ? msg.content.replace(/\n\n\[System Note: The user uploaded images[^\]]*\]/g, "") : "";

    return (
      <>
        {msg.images && msg.images.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {msg.images.map((url, i) => (
              <img key={i} src={url} alt="Uploaded attachment" className="max-w-[200px] max-h-[200px] rounded-md object-contain border border-white/20 bg-black/20 shadow-sm" />
            ))}
          </div>
        )}
        {msg.role === "assistant" ? (
          <div className="prose prose-xs prose-invert max-w-none [&>*]:my-1 [&_p]:whitespace-pre-wrap [&_li]:whitespace-pre-wrap [&_pre]:bg-background [&_pre]:border [&_pre]:border-border [&_pre]:rounded-md [&_pre]:p-2 [&_pre]:text-[10px] [&_code]:text-[10px] [&_h1]:text-base [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2 [&_h2]:text-sm [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-xs [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-primary">
            <AssistantContent content={displayContent} showInternals={isDetailed} />
          </div>
        ) : (
          <span className="whitespace-pre-wrap">{displayContent}</span>
        )}
        {msg.role === "user" && displayContent && (
          <div className="flex items-center justify-end gap-1 mt-1.5 pt-1.5 border-t border-white/20">
            <button
              className="text-white/70 hover:text-white p-0.5"
              title="Copy"
              onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard.writeText(displayContent);
              }}
            >
              <Copy className="w-3 h-3" />
            </button>
          </div>
        )}
        {msg.role === "assistant" && displayContent && (
          <div className="flex items-center gap-1 mt-1.5 pt-1.5 border-t border-border/50">
            <button
              className="text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] p-0.5 transition-colors"
              title="Copy"
              onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard.writeText(displayContent);
              }}
            >
              <Copy className="w-3 h-3" />
            </button>
          </div>
        )}
      </>
    );
  };

  // Keep intermediate steps hidden in the main view, but ensure the current step animates smoothly.
  const displayMessages = messages.filter((msg, index) => {
    if (msg.role === "user") return true;
    if (index === messages.length - 1) return true;
    const nextMsg = messages[index + 1];
    if (nextMsg && nextMsg.role === "user") return true;
    return false;
  });

  const turns: {
    id: string;
    userMsg: ChatMessage | null;
    assistantMsg: ChatMessage | null;
  }[] = [];
  let currentTurn: {
    id: string;
    userMsg: ChatMessage | null;
    assistantMsg: ChatMessage | null;
  } | null = null;
  for (const msg of displayMessages) {
    if (msg.role === "user") {
      if (currentTurn) turns.push(currentTurn);
      currentTurn = { id: msg.id, userMsg: msg, assistantMsg: null };
    } else {
      if (!currentTurn)
        currentTurn = { id: msg.id, userMsg: null, assistantMsg: msg };
      else currentTurn.assistantMsg = msg;
    }
  }
  if (currentTurn) turns.push(currentTurn);

  // Extract dynamic suggestions from the last assistant message
  let aiSuggestions: string[] = [];
  if (
    messages.length > 0 &&
    messages[messages.length - 1].role === "assistant"
  ) {
    try {
      const parsed = JSON.parse(messages[messages.length - 1].content);
      if (parsed.suggestions && Array.isArray(parsed.suggestions)) {
        aiSuggestions = parsed.suggestions;
      }
    } catch (e) {}
  }

  const filteredChats = chatList.filter((c) =>
    (c.title || "Untitled chat").toLowerCase().includes(historySearch.toLowerCase())
  );

  return (
    <div
      className={`flex flex-col h-full transition-colors duration-300 ${
        mode === "chat" ? "bg-[var(--chat-container-bg)]" : "bg-[var(--code-container-bg)]"
      }`}
    >
      {/* Chat Header */}
      <div className="p-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span className="text-xs font-semibold text-foreground">
            AI Assistant
          </span>
          {tokenCount && (
            <span className="text-[10px] font-mono text-[var(--chat-token-text)] bg-[var(--chat-token-bg)] border border-[var(--chat-token-border)] px-1.5 py-0.5 rounded-md transition-colors">
              {tokenCount} tokens
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="w-6 h-6 text-[var(--chat-header-btn)] hover:text-[var(--chat-header-btn-hover)] hover:bg-[var(--chat-header-btn-bg-hover)] transition-colors"
            onClick={handleShowGitHistory}
            title="Git history"
          >
            <GitCommit className="w-3 h-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="w-6 h-6 text-[var(--chat-header-btn)] hover:text-[var(--chat-header-btn-hover)] hover:bg-[var(--chat-header-btn-bg-hover)] transition-colors"
            onClick={handleShowHistory}
            title="Chat history"
          >
            <History className="w-3 h-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="w-6 h-6 text-[var(--chat-header-btn)] hover:text-[var(--chat-header-btn-hover)] hover:bg-[var(--chat-header-btn-bg-hover)] transition-colors"
            onClick={startNewChat}
            title="New chat"
          >
            <Plus className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Chat History Panel */}
      {showHistory && (
        <div className="border-b border-border bg-secondary/30 flex flex-col max-h-64">
          <div className="p-2 border-b border-border/50 bg-secondary/30 shrink-0">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search history..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full h-7 pl-7 pr-2 text-xs bg-[var(--ui-input-bg)] border border-[var(--ui-input-border)] rounded-md focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground transition-colors text-[var(--ui-input-text)]"
              />
            </div>
          </div>
          <div className="overflow-y-auto flex-1 min-h-0">
            {loadingChats ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              </div>
            ) : filteredChats.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">
                {chatList.length === 0 ? "No previous chats" : "No chats match your search"}
              </p>
            ) : (
              filteredChats.map((c) => (
                <button
                  key={c.id}
                  onClick={() => loadChat(c.id)}
                  className={`w-full text-left px-3 py-2 text-xs transition-colors hover:bg-[var(--ui-btn-secondary-hover)] ${
                    chatId === c.id
                      ? "bg-[var(--ui-btn-ghost-hover-bg)] text-[var(--ui-btn-primary-bg)]"
                      : "text-[var(--ui-input-text)]"
                  }`}
                >
                  {c.title || "Untitled chat"}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Git History Panel */}
      {showGitHistory && (
        <div className="border-b border-border bg-secondary/30 max-h-48 overflow-y-auto p-2">
          {loadingGit ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          ) : gitCommits.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">
              No git commits found
            </p>
          ) : (
            <div className="space-y-2">
              {gitCommits.map((c) => (
                <div
                  key={c.hash}
                  className="px-2 py-1.5 bg-background rounded border border-border text-xs transition-colors hover:bg-secondary/50"
                >
                  <p
                    className="text-foreground font-medium truncate"
                    title={c.message}
                  >
                    {c.message}
                  </p>
                  <div className="flex justify-between items-center mt-1 text-[10px] text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <span className="font-mono bg-primary/10 text-primary px-1 rounded border border-primary/20">
                        {c.hash.substring(0, 7)}
                      </span>
                      <span>{new Date(c.date).toLocaleString()}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-5 px-1.5 text-[9px] text-[var(--ui-btn-ghost-text)] hover:bg-[var(--ui-btn-destructive-hover-bg)] hover:text-[var(--ui-btn-destructive-text)] transition-colors"
                      onClick={() => handleRevertToCommit(c.hash)}
                    >
                      <RotateCcw className="w-2.5 h-2.5 mr-1" />
                      Revert
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Mode Toggle */}
      <div className="px-3 pt-3 pb-2">
        <div className="flex rounded-lg bg-[var(--ui-btn-secondary-bg)] p-1 gap-1 border border-[var(--ui-input-border)] transition-colors">
          <div
            role="button"
            onClick={() => setMode("chat")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
              mode === "chat"
                ? "bg-[var(--ui-btn-primary-bg)] text-[var(--ui-btn-primary-text)] shadow-sm"
                : "text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-ghost-hover-bg)]"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Chat
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  onClick={(e) => e.stopPropagation()}
                  className="p-0.5 rounded-full opacity-60 hover:opacity-100 transition-opacity"
                  title="Chat Mode Info"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                className="w-64 p-3 shadow-lg cursor-default"
                align="center"
                onClick={(e) => e.stopPropagation()}
              >
                <h4 className="text-sm font-semibold flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[var(--chat-icon)]" /> Chat
                  Mode
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Ask questions or brainstorm ideas. The AI will not make
                  changes to your project in this mode.
                </p>
              </PopoverContent>
            </Popover>
          </div>
          <div
            role="button"
            onClick={() => setMode("code")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
              mode === "code"
                ? "bg-[var(--ui-btn-primary-bg)] text-[var(--ui-btn-primary-text)] shadow-sm"
                : "text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-ghost-hover-bg)]"
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            Code
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  onClick={(e) => e.stopPropagation()}
                  className="p-0.5 rounded-full opacity-60 hover:opacity-100 transition-opacity"
                  title="Code Mode Info"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                className="w-64 p-3 shadow-lg cursor-default"
                align="center"
                onClick={(e) => e.stopPropagation()}
              >
                <h4 className="text-sm font-semibold flex items-center gap-1.5">
                  <Code className="w-3.5 h-3.5 text-[var(--code-icon)]" /> Code Mode
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Tell the AI what to build or change. The AI will directly edit
                  your project's code to make it happen.
                </p>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-3 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent hover:scrollbar-thumb-muted-foreground/30">
        {!projectId ? (
          <div className="pt-8 text-center">
            <p className="text-xs text-muted-foreground">
              Select a project to start chatting.
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="pt-4">
            <div className="text-center mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-[200px] mx-auto">
                {mode === "chat"
                  ? "Describe what you want to build and I'll help you create it."
                  : "Ask me to generate or modify code for your page."}
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider px-1">
                Suggestions
              </p>
              {suggestedPrompts.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => setInput(prompt)}
                  className="w-full text-left px-2.5 py-2 rounded-md text-xs text-[var(--ui-btn-secondary-text)] hover:bg-[var(--ui-btn-secondary-hover)] transition-colors leading-relaxed"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col min-h-full">
            <div className="flex flex-col flex-1 justify-end space-y-3 relative pb-2">
              <div className="flex justify-center mb-auto pt-2 sticky top-0 z-10">
                <button
                  onClick={() => setShowFullHistory(true)}
                  className="text-[10px] bg-[var(--ui-btn-secondary-bg)] backdrop-blur-md border border-[var(--ui-input-border)] text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] px-3 py-1.5 rounded-full transition-colors flex items-center gap-1.5 shadow-sm animate-in fade-in"
                >
                  <History className="w-3 h-3" />
                  See detailed log
                </button>
              </div>

              <div className="relative w-full flex flex-col justify-end gap-3">
                {turns.map((turn, turnIndex) => {
                  const isLastTurn = turnIndex === turns.length - 1;

                  return (
                    <div
                      key={turn.id}
                      className="space-y-3 flex flex-col w-full"
                    >
                      {turn.userMsg && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.98, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          className="flex w-full justify-end"
                        >
                          <div
                            className={`rounded-xl px-3 py-2 text-xs leading-relaxed overflow-hidden transition-all duration-300 ${
                              turn.userMsg.mode === "code"
                                ? "bg-[var(--code-bubble-bg)] text-white rounded-br-sm ml-auto max-w-[90%]"
                                : "bg-[var(--chat-bubble-bg)] text-white rounded-br-sm ml-auto max-w-[90%]"
                            }`}
                          >
                            {renderMessageContent(turn.userMsg)}
                          </div>
                        </motion.div>
                      )}

                      {turn.assistantMsg && turn.assistantMsg.content && (
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={turn.assistantMsg.id}
                            initial={
                              isLastTurn
                                ? {
                                    opacity: 0,
                                    filter: "blur(4px)",
                                    scale: 0.98,
                                    y: 10,
                                  }
                                : { opacity: 0, y: 10 }
                            }
                            animate={
                              isLastTurn
                                ? {
                                    opacity: 1,
                                    filter: "blur(0px)",
                                    scale: 1,
                                    y: 0,
                                  }
                                : { opacity: 1, y: 0 }
                            }
                            exit={
                              isLastTurn
                                ? {
                                    opacity: 0,
                                    filter: "blur(4px)",
                                    scale: 0.98,
                                    y: -10,
                                  }
                                : { opacity: 0, y: -10 }
                            }
                            transition={{ duration: 0.3, ease: "easeOut" }}
                            className="flex w-full justify-start"
                          >
                            <div
                              className={`rounded-xl px-3 py-2 text-xs leading-relaxed overflow-hidden transition-all duration-300 ${
                                turn.assistantMsg.isFinalAnswer
                                  ? "bg-[var(--assistant-final-bg)] border border-[var(--assistant-final-border)] text-secondary-foreground rounded-bl-sm w-[95%]"
                                  : "bg-secondary text-secondary-foreground rounded-bl-sm w-[95%]"
                              }`}
                            >
                              {renderMessageContent(turn.assistantMsg)}
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 mt-3">
              {(isThinking ||
                (isStreaming &&
                  messages[messages.length - 1]?.content === "")) && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[var(--ui-btn-secondary-bg)] w-fit rounded-bl-sm transition-colors"
                >
                  <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                  <span className="text-xs text-muted-foreground font-medium">
                    Thinking...
                  </span>
                </motion.div>
              )}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-border flex flex-col gap-2 relative min-w-0">
        <AnimatePresence>
          {messageQueue.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute bottom-full left-3 right-3 mb-2 bg-[var(--ui-input-bg)] backdrop-blur-md shadow-lg border border-[var(--ui-input-border)] rounded-lg p-2.5 flex items-center justify-between z-10 transition-colors"
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-6 h-6 rounded-md bg-primary/20 flex items-center justify-center shrink-0 border border-primary/20">
                  <span className="text-[11px] font-bold text-primary">
                    {messageQueue.length}
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-bold text-[var(--ui-btn-ghost-text)] uppercase tracking-wider transition-colors">
                    Up Next
                  </span>
                  <span className="text-xs text-[var(--ui-input-text)] truncate transition-colors">
                    {messageQueue[0].text}
                  </span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-[11px] text-[var(--ui-btn-destructive-text)] hover:text-[var(--ui-btn-destructive-text)] hover:bg-[var(--ui-btn-destructive-hover-bg)] px-2.5 shrink-0 transition-colors"
                onClick={() => setMessageQueue([])}
              >
                Clear Queue
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        <div
          className={`rounded-lg border bg-[var(--ui-input-bg)] transition-colors ${mode === "code" ? "border-[var(--code-input-border)]" : "border-[var(--chat-input-border)]"}`}
        >
          <div className="p-2">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={handlePaste}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={
                !projectId
                  ? "Select a project first..."
                  : mode === "chat"
                    ? "What do you want to build?"
                    : "Describe the code you need..."
              }
              className="w-full bg-transparent text-xs text-[var(--ui-input-text)] placeholder-[var(--ui-btn-ghost-text)] outline-none resize-none min-h-[32px] max-h-[120px] leading-relaxed transition-colors"
              rows={1}
              disabled={!projectId}
            />
          </div>
          <FilePreviewBar
            files={attachedFiles}
            onRemove={(id) =>
              setAttachedFiles((prev) => prev.filter((f) => f.id !== id))
            }
          />
          <div className="flex items-center justify-between px-2 pb-2">
            <div className="flex items-center gap-0.5">
              <FileUploadButton
                variant="attach"
                onFilesSelected={async (files) => {
                  const uploaded = await createUploadedFiles(files);
                  setAttachedFiles((prev) => [...prev, ...uploaded]);
                }}
              />
              <FileUploadButton
                variant="image"
                onFilesSelected={async (files) => {
                  const uploaded = await createUploadedFiles(files);
                  setAttachedFiles((prev) => [...prev, ...uploaded]);
                }}
              />
              <VoiceInput
                ref={voiceInputRef}
                onStateChange={setIsVoiceRecording}
                onTranscript={(text) => setInput((prev) => prev + text)}
              />
            </div>

            <div className="flex items-center justify-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleVisualEdit}
                className={`h-7 px-2 text-[11px] gap-1.5 transition-colors ${
                  isVisualEdit
                    ? "bg-[var(--ui-btn-primary-bg)]/20 text-[var(--ui-btn-primary-bg)] border border-[var(--ui-btn-primary-bg)]/30 shadow-sm"
                    : "text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-ghost-hover-bg)]"
                }`}
                title="Select elements in preview to edit"
              >
                <MousePointerClick className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isVisualEdit ? "Select Element" : "Visual Edit"}</span>
              </Button>
            </div>

            {isVoiceRecording ? (
              <Button
                size="icon"
                type="button"
                className="w-7 h-7 bg-[var(--ui-btn-destructive-bg)] text-[var(--ui-btn-destructive-text)] hover:bg-[var(--ui-btn-destructive-hover-bg)] relative transition-colors"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => voiceInputRef.current?.stopRecording()}
                title="Stop recording"
              >
                <span className="absolute inset-0 rounded-md border-2 border-[var(--ui-btn-destructive-text)] animate-ping opacity-50" />
                <Square className="w-3 h-3 fill-current" />
              </Button>
            ) : (
              <div className="flex items-center gap-1">
                {isStreaming && (
                  <Button
                    size="icon"
                    type="button"
                    className="w-7 h-7 bg-transparent text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-secondary-hover)] transition-colors"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      if (input.trim()) {
                        setMessageQueue((prev) => [
                          ...prev,
                          { text: input.trim(), mode },
                        ]);
                        setInput("");
                        setAttachedFiles([]);
                      }
                    }}
                    disabled={!input.trim()}
                    title="Add to queue"
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                  </Button>
                )}
                {isStreaming ? (
                  <Button
                    size="icon"
                    type="button"
                    className="w-7 h-7 bg-[var(--ui-btn-destructive-bg)] text-[var(--ui-btn-destructive-text)] hover:bg-[var(--ui-btn-destructive-hover-bg)] hover:text-[var(--ui-btn-destructive-text)] transition-colors"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      abortRef.current?.abort();
                      setIsStreaming(false);
                      setIsThinking(false);
                    }}
                    title="Stop generation"
                  >
                    <Square className="w-3 h-3 fill-current" />
                  </Button>
                ) : (
                  <Button
                    size="icon"
                    type="button"
                    className="w-7 h-7 bg-[var(--chat-send-bg)] text-[var(--chat-send-icon)] hover:bg-[var(--chat-send-hover)] shadow-[var(--chat-send-shadow)] transition-all"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => sendMessage()}
                    disabled={
                      (!input.trim() && attachedFiles.length === 0) ||
                      !projectId
                    }
                    title="Send message"
                  >
                    <Send className="w-3 h-3" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
        <p
          className={`text-[10px] text-center mt-2 ${mode === "code" ? "text-[var(--code-helper-text)]" : "text-[var(--chat-helper-text)]"}`}
        >
          {mode === "chat" ? "Chat mode" : "Code mode"} · Shift+Enter for new
          line
        </p>
      </div>

      {/* OVERLAY for Full Chat History */}
      <DetailedChatInfo
        isOpen={showFullHistory}
        onClose={() => setShowFullHistory(false)}
        messages={messages}
        renderMessageContent={renderMessageContent}
      />
    </div>
  );
};

export default BuilderChat;
