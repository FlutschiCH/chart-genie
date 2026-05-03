import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Send,
  Users,
  Bot,
  Search,
  MoreHorizontal,
  MessageCircle,
  UsersRound,
  Rocket,
  Loader2,
  UserPlus,
  Link2,
  Copy,
  Check,
  Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import cobuildLogo from "@/assets/cobuild_logo.png";
import ProfileDropdown from "@/components/ProfileDropdown";
import ToolSwitcher from "@/components/ToolSwitcher";
import SiteFooter from "@/components/SiteFooter";
import VoiceInput from "@/components/VoiceInput";
import {
  FileUploadButton,
  FilePreviewBar,
  UploadedFile,
  createUploadedFiles,
} from "@/components/FileUpload";
import { useAuth } from "@/lib/auth";
import {
  useCoop,
  CoopChat as CoopChatType,
  CoopMessage,
} from "@/hooks/use-coop";

const CoopChat = () => {
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const {
    user,
    groups,
    soloChats,
    groupChats,
    messages,
    loading,
    messagesLoading,
    activeChat,
    selectChat,
    sendMessage,
    convertToBuilder,
  } = useCoop();

  const [input, setInput] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<UploadedFile[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [converting, setConverting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const voiceInputRef = useRef<{ stopRecording: () => void }>(null);

  const inviteLink = `${window.location.origin}/coop?invite=${activeChat?.id || "general"}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(inviteLink);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleInvite = () => {
    if (!inviteEmail.trim()) return;
    // TODO: integrate with backend invite endpoint
    setInviteEmail("");
    setInviteOpen(false);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() && attachedFiles.length === 0) return;
    const filesToSend = attachedFiles.map((f) => f.file);
    sendMessage(input.trim(), filesToSend.length > 0 ? filesToSend : undefined);
    setInput("");
    setAttachedFiles([]);
  };

  const handleBuildInWeb = (msg: CoopMessage) => {
    navigate(`/web?prompt=${encodeURIComponent(msg.content)}`);
  };

  const handleConvertToBuilder = async () => {
    setConverting(true);
    try {
      const result = await convertToBuilder();
      if (result?.summary) {
        navigate(
          `/web?prompt=${encodeURIComponent(result.summary)}${result.projectId ? `&project=${result.projectId}` : ""}`,
        );
      }
    } finally {
      setConverting(false);
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  const ChatItem = ({
    chat,
    active,
  }: {
    chat: CoopChatType;
    active: boolean;
  }) => (
    <button
      onClick={() => selectChat(chat)}
      className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-colors ${
        active
          ? "bg-secondary text-foreground"
          : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
      }`}
    >
      <span className="flex-1 text-left truncate">{chat.name}</span>
      {(chat.unread ?? 0) > 0 && (
        <span className="text-[10px] font-mono font-bold bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center">
          {chat.unread}
        </span>
      )}
    </button>
  );

  // Find active group's members
  const activeGroup = activeChat
    ? groups.find((g) => g.id === activeChat.id)
    : null;

  return (
    <div className="h-screen flex bg-background">
      {/* Sidebar */}
      <aside className="w-60 border-r border-border bg-card flex flex-col">
        <div className="h-12 border-b border-border flex items-center px-4 gap-2">
          <Link
            to="/"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="w-px h-5 bg-border" />
          <img src={cobuildLogo} alt="CoBuild" className="h-5 w-auto" />
          <span className="text-xs text-muted-foreground font-mono">
            · Coop
          </span>
        </div>

        <div className="p-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-secondary text-sm">
            <Search className="w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search..."
              className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="px-4 space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-full" />
            <Skeleton className="h-7 w-full" />
            <Skeleton className="h-4 w-20 mt-4" />
            <Skeleton className="h-7 w-full" />
          </div>
        ) : (
          <>
            {/* Solo Chats */}
            <div className="px-3 mb-1">
              <div className="flex items-center gap-1.5 px-2">
                <MessageCircle className="w-3 h-3 text-muted-foreground" />
                <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-wider">
                  Direct Messages
                </span>
              </div>
            </div>

            <div className="px-2 space-y-0.5">
              {soloChats.length === 0 ? (
                <p className="px-3 py-1.5 text-xs text-muted-foreground italic">
                  No conversations yet
                </p>
              ) : (
                soloChats.map((ch) => (
                  <ChatItem
                    key={ch.id}
                    chat={ch}
                    active={activeChat?.id === ch.id}
                  />
                ))
              )}
            </div>

            {/* Group Chats */}
            <div className="px-3 mt-5 mb-1">
              <div className="flex items-center gap-1.5 px-2">
                <UsersRound className="w-3 h-3 text-muted-foreground" />
                <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-wider">
                  Groups
                </span>
              </div>
            </div>
            <div className="px-2 space-y-0.5">
              {groupChats.length === 0 ? (
                <p className="px-3 py-1.5 text-xs text-muted-foreground italic">
                  No groups yet
                </p>
              ) : (
                groupChats.map((ch) => (
                  <ChatItem
                    key={ch.id}
                    chat={ch}
                    active={activeChat?.id === ch.id}
                  />
                ))
              )}
            </div>

            {/* Group Members (when a group is active) */}
            {activeGroup && (
              <>
                <div className="px-3 mt-5 mb-1">
                  <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-wider px-2">
                    Members
                  </span>
                </div>
                <div className="px-2 space-y-0.5 flex-1">
                  {activeGroup.members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm text-muted-foreground"
                    >
                      <div className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-[10px] font-bold">
                        {m.name[0]}
                      </div>
                      <span>{m.name}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        <div className="mt-auto" />
        <SiteFooter />
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-12 border-b border-border flex items-center justify-between px-5 glass">
          <div className="flex items-center gap-2">
            {activeChat ? (
              <>
                <Users className="w-4 h-4 text-muted-foreground" />
                <span className="font-semibold text-foreground text-sm">
                  {activeChat.name}
                </span>
              </>
            ) : (
              <span className="text-sm text-muted-foreground">
                Select a conversation
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Convert to Builder */}
            {activeChat && messages.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleConvertToBuilder}
                disabled={converting}
                className="h-8 gap-1.5 text-xs font-mono border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
              >
                {converting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Rocket className="w-3.5 h-3.5" />
                )}
                Convert to Builder
              </Button>
            )}

            <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-xs font-mono border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Invite
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-foreground">
                    <Users className="w-4 h-4 text-primary" />
                    Invite to {activeChat?.name || "Coop"}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-2">
                  {/* Email invite */}
                  <div className="space-y-2">
                    <label className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                      Invite by email
                    </label>
                    <div className="flex gap-2">
                      <Input
                        type="email"
                        placeholder="colleague@company.com"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleInvite()}
                        className="flex-1"
                      />
                      <Button
                        size="sm"
                        onClick={handleInvite}
                        disabled={!inviteEmail.trim()}
                        className="glow-cyan"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-[10px] font-mono text-muted-foreground uppercase">
                      or
                    </span>
                    <div className="flex-1 h-px bg-border" />
                  </div>

                  {/* Share link */}
                  <div className="space-y-2">
                    <label className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                      Share invite link
                    </label>
                    <div className="flex gap-2">
                      <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-md bg-secondary text-sm text-muted-foreground overflow-hidden">
                        <Link2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate text-xs">{inviteLink}</span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCopyLink}
                        className="shrink-0"
                      >
                        {linkCopied ? (
                          <Check className="w-3.5 h-3.5 text-green-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 text-muted-foreground"
            >
              <Search className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 text-muted-foreground"
            >
              <MoreHorizontal className="w-4 h-4" />
            </Button>
            <div className="w-px h-5 bg-border mx-1" />
            <ToolSwitcher />
            <div className="w-px h-5 bg-border mx-1" />
            <ProfileDropdown />
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {!activeChat ? (
            <div className="flex-1 flex items-center justify-center h-full">
              <p className="text-sm text-muted-foreground">
                Start typing below to begin a new conversation, or pick a chat
                from the sidebar.
              </p>
            </div>
          ) : messagesLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-sm text-muted-foreground">
                No messages yet. Start the conversation!
              </p>
            </div>
          ) : (
            <AnimatePresence>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-3 group"
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      msg.is_ai
                        ? "bg-primary/20 text-primary"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {msg.is_ai ? "⚡" : msg.user_name[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`text-sm font-semibold ${msg.is_ai ? "text-primary" : "text-foreground"}`}
                      >
                        {msg.user_name}
                      </span>
                      {msg.is_ai && (
                        <span className="text-[10px] font-mono bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                          AI
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">
                        {formatTime(msg.created_at)}
                      </span>
                    </div>
                    <p className="text-sm text-secondary-foreground mt-0.5 leading-relaxed">
                      {msg.content}
                    </p>
                  </div>
                  {/* Build in Web button */}
                  <button
                    onClick={() => handleBuildInWeb(msg)}
                    title="Build this idea in Web Builder"
                    className="opacity-0 group-hover:opacity-100 transition-opacity self-start mt-1 p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-primary"
                  >
                    <Rocket className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="px-5 pb-5 pt-2">
          <div className="rounded-lg border border-glow bg-card">
            <FilePreviewBar
              files={attachedFiles}
              onRemove={(id) =>
                setAttachedFiles((prev) => prev.filter((f) => f.id !== id))
              }
            />
            <div className="flex items-center gap-2 p-3">
              <FileUploadButton
                variant="attach"
                onFilesSelected={async (files) => {
                  const uploaded = await createUploadedFiles(files);
                  setAttachedFiles((prev) => [...prev, ...uploaded]);
                }}
              />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder={
                  activeChat
                    ? `Message ${activeChat.name}...`
                    : "Start a new conversation..."
                }
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              />
              <VoiceInput
                ref={voiceInputRef}
                userRole={authUser?.role || ""}
                onStateChange={setIsVoiceRecording}
                onTranscript={(text) => setInput((prev) => prev + text)}
              />
              {isVoiceRecording ? (
                <Button
                  size="icon"
                  type="button"
                  className="w-8 h-8 bg-destructive text-destructive-foreground hover:bg-destructive/90 relative"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => voiceInputRef.current?.stopRecording()}
                  title="Stop recording"
                >
                  <span className="absolute inset-0 rounded-md border-2 border-destructive animate-ping opacity-50" />
                  <Square className="w-3.5 h-3.5 fill-current" />
                </Button>
              ) : (
                <Button
                  size="icon"
                  type="button"
                  className="w-8 h-8 glow-cyan"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleSend}
                  disabled={!input.trim() && attachedFiles.length === 0}
                >
                  <Send className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CoopChat;
