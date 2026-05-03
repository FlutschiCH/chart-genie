import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { Globe, MessageSquare, ArrowRight, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import ProfileDropdown from "@/components/ProfileDropdown";
import { ChatInput } from "@/components/ChatInput";
import { UploadedFile } from "@/components/FileUpload";
import { Mode } from "@/components/ChatBuilder";
import cobuildLogo from "@/assets/cobuild_logo.png";
import SiteFooter from "@/components/SiteFooter";

const tools = [
  {
    title: "Web Builder",
    description:
      "Build beautiful websites with AI. Drag, drop, prompt — ship in minutes.",
    icon: Globe,
    path: "/web",
    gradient: "from-primary/20 to-primary/5",
  },
  {
    title: "Coop Chat",
    description:
      "Real-time team chat powered by AI. Collaborate, brainstorm, build together.",
    icon: MessageSquare,
    path: "/coop",
    gradient: "from-accent/20 to-accent/5",
  },
];

const Home = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Mode>("chat");
  const [attachedFiles, setAttachedFiles] = useState<UploadedFile[]>([]);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [messageQueue, setMessageQueue] = useState<{ text: string; mode: Mode }[]>([]);
  const [isNavigating, setIsNavigating] = useState(false);

  const voiceInputRef = useRef<{ stopRecording: () => void }>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSendMessage = () => {
    if (!input.trim() && attachedFiles.length === 0) return;
    setIsNavigating(true);
    setTimeout(() => {
      navigate(`/web?prompt=${encodeURIComponent(input)}`);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-background gradient-mesh">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 glass">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={cobuildLogo} alt="CoBuild" className="h-8 w-auto" />
          </Link>
          <div className="hidden md:flex items-center gap-6">
            <Link
              to="/web"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Web Builder
            </Link>
            <Link
              to="/coop"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Coop Chat
            </Link>
            <Link
              to="/pricing"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Pricing
            </Link>
          </div>
          {user ? (
            <ProfileDropdown />
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Sign In
                </Button>
              </Link>
              <Link to="/login">
                <Button size="sm" className="glow-cyan">
                  Get Started
                </Button>
              </Link>
            </div>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-glow bg-secondary/50 text-xs font-mono text-primary mb-6">
              <Sparkles className="w-3 h-3" />
              Webpages. Games. Prompt Co-Op
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6">
              <span className="text-foreground">Build & Chat</span>
              <br />
              <span className="text-gradient">with AI superpowers</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              Two powerful tools. One platform. Create websites and collaborate
              with your team exclusively by chatting with AI.
            </p>
          
          <motion.div
            className="max-w-2xl mx-auto text-left relative z-10"
            animate={isNavigating ? { scale: 0.95, opacity: 0, y: 20 } : { scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <div className="shadow-2xl rounded-xl ring-1 ring-border/50 bg-card/80 backdrop-blur-xl relative overflow-hidden">
              {isNavigating && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md rounded-xl transition-all">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span className="ml-3 text-sm font-medium animate-pulse">Initializing Builder...</span>
                </div>
              )}
              <ChatInput
                projectId="home-prompt" // Passed to ensure the component is enabled
                input={input}
                setInput={setInput}
                mode={mode}
                setMode={setMode}
                attachedFiles={attachedFiles}
                setAttachedFiles={setAttachedFiles}
                isVoiceRecording={isVoiceRecording}
                setIsVoiceRecording={setIsVoiceRecording}
                voiceInputRef={voiceInputRef}
                isVisualEdit={false}
                toggleVisualEdit={() => {}}
                isStreaming={false}
                onStop={() => {}}
                messageQueue={messageQueue}
                setMessageQueue={setMessageQueue}
                textareaRef={textareaRef}
                sendMessage={handleSendMessage}
                handlePaste={() => {}}
              />
            </div>
          </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Tool Cards */}
      <section className="px-6 pb-32">
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-6">
          {tools.map((tool, i) => (
            <motion.div
              key={tool.title}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 + i * 0.15 }}
            >
              <Link to={tool.path}>
                <div
                  className={`group relative rounded-xl border border-glow bg-gradient-to-b ${tool.gradient} p-8 hover:border-primary/40 transition-all duration-300 cursor-pointer`}
                >
                  <div className="flex items-start justify-between mb-6">
                    <div className="p-3 rounded-lg bg-secondary">
                      <tool.icon className="w-6 h-6 text-primary" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    {tool.title}
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {tool.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
};

export default Home;