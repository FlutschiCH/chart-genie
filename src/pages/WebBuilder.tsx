import { useState, useRef, useCallback, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import {
  Link,
  useParams,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  Plus,
  ArrowLeft,
  Save,
  FileText,
  MessageSquare,
  RotateCw,
  RefreshCw,
  Loader2,
  Package,
  Hammer,
  GitBranch,
  Eye,
  Upload,
  ChevronDown,
  Github,
  ExternalLink,
  Code,
  X,
  Bot,
  Database,
  Bell,
  BellOff,
  Monitor,
  Tablet,
  Smartphone,
  Home,
  Settings,
  Sun,
  Moon,
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import cobuildLogo from "@/assets/cobuild_logo.png";
import ChatBuilder from "@/components/ChatBuilder";
import ProjectSelector from "@/components/ProjectSelector";
import ProfileDropdown from "@/components/ProfileDropdown";
import { Project, useProjects } from "@/hooks/use-projects";
import { useBackendSocket } from "@/hooks/useBackendSocket";
import { useApiConfig } from "@/lib/api-config";
import ProjectNotes from "@/components/ProjectNotes";
import SiteFooter from "@/components/SiteFooter";
import { getProjectPreviewUrl, sanitizeSubdomain } from "@/lib/subdomain";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "@/hooks/use-toast";
import EditorPage from "@/pages/Editor";
import { ShareProjectDialog } from "@/components/ShareProjectDialog";
import { DeployModal } from "@/components/Deploy";
import { ProjectSettingsDialog } from "@/components/ProjectSettingsDialog";
import { ThemeProvider, useTheme } from "@/components/theme-provider";

const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      title="Toggle theme"
    >
      <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
};

type SidebarTab = "chat";

const WebBuilder = () => {
  const { user } = useAuth();
  const { chatId: urlChatId } = useParams<{ chatId?: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isMobile = useIsMobile();
  const coopPrompt = searchParams.get("prompt");

  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("chat");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(400);
  const [previewDevice, setPreviewDevice] = useState<
    "desktop" | "tablet" | "mobile"
  >("desktop");
  const [mobileView, setMobileView] = useState<"chat" | "preview">(() => {
    const saved = localStorage.getItem("cobuild_mobile_view");
    return saved === "preview" ? "preview" : "chat";
  });
  const [showEditor, setShowEditor] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isRebuilding, setIsRebuilding] = useState(false);
  const [isSwitchingProject, setIsSwitchingProject] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [deploymentReady, setDeploymentReady] = useState<boolean | null>(null);
  const isDragging = useRef(false);
  const {
    projects,
    loading: projectsLoading,
    createProject,
    deleteProject,
    refetch: refetchProjects,
  } = useProjects();

  // Sync selectedProject with projects list updates to ensure repo_url is visible after transfer
  useEffect(() => {
    if (selectedProject && projects.length > 0) {
      const current = projects.find((p) => p.id === selectedProject.id);
      if (current && current.repo_url !== selectedProject.repo_url) {
        setSelectedProject(current);
      }
    }
  }, [projects, selectedProject]);

  const { apiBase } = useApiConfig();
  const { connected, sendMessage, previewReloadKey } = useBackendSocket(
    apiBase,
    selectedProject?.id,
  );

  const [githubConnected, setGithubConnected] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem("cobuild_sound_enabled");
    return saved !== "false";
  });

  useEffect(() => {
    const checkGitStatus = async () => {
      try {
        const res = await fetch(`${apiBase}/git/github/user`, { credentials: "include" });
        if (res.ok) setGithubConnected(true);
      } catch (e) {}
    };
    checkGitStatus();
  }, [apiBase]);

  const handleConnectGitHub = async () => {
    try {
      const res = await fetch(`${apiBase}/git/auth/github/url`, {
        credentials: "include",
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (e) {
      toast({
        title: "Connection Failed",
        description: "Could not initiate GitHub connection",
        variant: "destructive",
      });
    }
  };

  const handleTransfer = async () => {
    if (!selectedProject) return;
    toast({
      title: "Creating on GitHub",
      description: "Creating repository and pushing project...",
    });
    try {
      const res = await fetch(`${apiBase}/projects/${selectedProject.id}/transfer_to_git`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: selectedProject.name, private: false }),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Creation failed");
      await refetchProjects();
      toast({
        title: "Success",
        description: "Project created on your GitHub",
      });
    } catch (e: any) {
      toast({
        title: "Creation Failed",
        description: e.message || "Could not create project on GitHub",
        variant: "destructive",
      });
    }
  };

  const handlePushToGit = async () => {
    if (!selectedProject) return;
    toast({
      title: "Pushing to GitHub",
      description: "Committing and pushing changes...",
    });
    try {
      const res = await fetch(`${apiBase}/git/push`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: selectedProject.id, message: "Manual update from CoBuild" }),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Push failed");
      toast({
        title: "Success",
        description: "Changes pushed to GitHub",
      });
    } catch (e: any) {
      toast({
        title: "Push Failed",
        description: e.message || "Could not push to GitHub",
        variant: "destructive",
      });
    }
  };

  const playNotificationSound = useCallback(
    (isTest = false, soundUrl?: string) => {
      if (!soundEnabled && !isTest) return;

      try {
        const fallbackChime =
          "https://cdn.freesound.org/previews/411/411088_5121236-lq.mp3";
        const targetSound =
          typeof soundUrl === "string" && soundUrl
            ? `/${soundUrl}`
            : fallbackChime;
        const audio = new Audio(targetSound);
        audio.volume = 0.5;

        audio.onerror = () => {
          if (targetSound !== fallbackChime) {
            const fallbackAudio = new Audio(fallbackChime);
            fallbackAudio.volume = 0.5;
            fallbackAudio.play().catch(() => {});
          }
        };

        audio
          .play()
          .then(() => {
            if (isTest)
              toast({
                title: "Sound Played",
                description: "You should hear a chime.",
              });
          })
          .catch((e) => {
            console.warn(
              "Browser blocked audio autoplay (User must interact with page first):",
              e,
            );
            if (isTest) {
              toast({
                title: "Audio Blocked",
                description:
                  "Your browser blocked the sound. Interact with the page first.",
                variant: "destructive",
              });
            }
          });

        if ("Notification" in window) {
          if (Notification.permission === "granted") {
            new Notification(isTest ? "CoBuild AI Test" : "CoBuild AI", {
              body: isTest
                ? "This is a test notification from the WebBuilder!"
                : "Task complete! The AI has finished a response.",
              icon: "/favicon.ico",
            });
          } else if (Notification.permission !== "denied" && isTest) {
            Notification.requestPermission().then((permission) => {
              if (permission === "granted") {
                new Notification("CoBuild AI", {
                  body: "Notifications are now enabled!",
                  icon: "/favicon.ico",
                });
              }
            });
          }
        }
      } catch (e) {
        console.error("Notification error:", e);
      }
    },
    [soundEnabled],
  );

  const toggleSound = useCallback(() => {
    const nextState = !soundEnabled;
    setSoundEnabled(nextState);
    localStorage.setItem("cobuild_sound_enabled", String(nextState));

    if (nextState) {
      toast({
        title: "Sound Enabled",
        description: "Notification sounds are now on.",
      });
      playNotificationSound(true);
    } else {
      toast({
        title: "Sound Muted",
        description: "Notification sounds are now off.",
      });
    }
  }, [soundEnabled, playNotificationSound]);

  const [manualReloadKey, setManualReloadKey] = useState(0);
  const [deployLoading, setDeployLoading] = useState<string | null>(null);
  const [iframePath, setIframePath] = useState("/");
  const [routeInput, setRouteInput] = useState("/");
  const [iframeLoading, setIframeLoading] = useState(true);
  const [previewError, setPreviewError] = useState<{
    message: string;
    stack: string | null;
  } | null>(null);
  const [availableRoutes, setAvailableRoutes] = useState<string[]>([]);
  const [routesOpen, setRoutesOpen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const routeDropdownRef = useRef<HTMLDivElement>(null);
  const previewUrl = selectedProject
    ? getProjectPreviewUrl(
        selectedProject.name,
        selectedProject.id,
        apiBase,
        user?.id,
      )
    : null;

  let cacheBustedPreviewUrl = null;
  if (previewUrl) {
    try {
      const url = new URL(previewUrl, window.location.origin);
      if (iframePath !== "/") {
        url.pathname = `${url.pathname.replace(/\/$/, "")}${iframePath}`;
      }
      url.searchParams.set("_cb", `${manualReloadKey}_${previewReloadKey}`);
      
      if (previewUrl.startsWith("/")) {
        cacheBustedPreviewUrl = url.pathname + url.search + url.hash;
      } else {
        cacheBustedPreviewUrl = url.toString();
      }
    } catch (e) {
      cacheBustedPreviewUrl = `${previewUrl}${previewUrl.includes("?") ? "&" : "?"}_cb=${manualReloadKey}_${previewReloadKey}`;
    }
  }

  const handleDeploy = useCallback(
    async (action: "gitClone" | "deploy") => {
      if (!selectedProject || !user) return;
      setDeployLoading(action);
      try {
        let url = `${apiBase}/deploy/${action}`;
        let body: Record<string, any> = {
          projectId: selectedProject.id,
          userId: user.id,
        };

        if (action === "gitClone") {
          url = `${apiBase}/deploy/hard-clone`;
          body = { project_id: selectedProject.id };
        } else if (action === "deploy") {
          body.messages = [];
        }

        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          credentials: "include",
        });
        const data = await res.json();
        if (!res.ok) {
          console.error(`Deploy ${action} failed:`, data.error);
          toast({
            title: "Error",
            description: data.error || `Action ${action} failed`,
            variant: "destructive",
          });
        } else if (action === "gitClone") {
          toast({
            title: "Success",
            description: "Project cloned successfully",
          });
        }
      } catch (e) {
        console.error(`Deploy ${action} error:`, e);
        toast({
          title: "Error",
          description: "Network error",
          variant: "destructive",
        });
      } finally {
        setDeployLoading(null);
      }
    },
    [apiBase, selectedProject, user],
  );

  // Listen for events (route changes, clicks, performance) from the preview iframe
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === "route_change" && typeof e.data.path === "string") {
        let path = e.data.path;
        path = path.replace(/^\/preview\/[^/]+\/[^/]+/, "") || "/";

        try {
          const url = new URL(path, window.location.origin);
          url.searchParams.delete("p_id");
          url.searchParams.delete("u_id");
          path = url.pathname + url.search + url.hash;
        } catch {
          // Ignore parsing errors and fallback to the original path
        }

        setIframePath(path);
        setRouteInput(path);
      } else if (e.data?.type === "route_metrics") {
        console.log(`loading ${e.data.files} files`);
        console.log(`took ${e.data.duration} ms`);
        setIframeLoading(false);
      } else if (e.data?.type === "send-to-ai") {
        // Automatically switch back to the AI Chat tab on mobile when an element is clicked
        if (isMobile) {
          setMobileView("chat");
          localStorage.setItem("cobuild_mobile_view", "chat");
        }
      } else if (e.data?.type === "action_start") {
        console.log(`[Preview Interaction] 🖱️ Clicked: ${e.data.target}`);
        fetch(`${apiBase}/api/log_interaction`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "action_start", target: e.data.target }),
        }).catch(() => {});
      } else if (e.data?.type === "action_perf") {
        console.log(
          `[Preview Interaction] ⚡ Action resolved in ${e.data.duration.toFixed(0)}ms for: ${e.data.target}`,
        );
        fetch(`${apiBase}/api/log_interaction`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "action_perf",
            target: e.data.target,
            duration: e.data.duration,
          }),
        }).catch(() => {});
      } else if (e.data?.type === "runtime_error") {
        console.error("[Preview Error]", e.data.message, e.data.stack);
        setIframeLoading(false);
        setPreviewError({
          message: e.data.message || "Unknown error",
          stack: e.data.stack || null,
        });
        if (connected) {
          sendMessage({
            type: "iframe_log",
            level: "error",
            args: [{ message: e.data.message, stack: e.data.stack }],
            projectId: selectedProject?.id,
            chatId: urlChatId,
            route: iframePath,
          });
        }
      } else if (e.data?.type === "console") {
        const { level, args } = e.data;
        if (connected) {
          sendMessage({
            type: "iframe_log",
            level: level,
            args: args,
            projectId: selectedProject?.id,
            chatId: urlChatId,
            route: iframePath,
          });
        }
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [
    apiBase,
    connected,
    sendMessage,
    selectedProject?.id,
    urlChatId,
    iframePath,
    isMobile,
  ]);

  // Reset iframe path on project change
  useEffect(() => {
    setIframePath("/");
    setRouteInput("/");
    setIframeLoading(true);
    setPreviewError(null);
  }, [selectedProject?.id]);

  // Handle reload loading states
  useEffect(() => {
    setIframeLoading(true);
    setPreviewError(null);
  }, [previewReloadKey, manualReloadKey]);

  // Fetch available routes when project changes or preview is refreshed
  useEffect(() => {
    if (!selectedProject || !user) {
      setAvailableRoutes([]);
      return;
    }
    const fetchRoutes = async () => {
      const targetUrl = `${apiBase}/projects/${selectedProject.id}/routes`;
      console.log(`[WebBuilder] Fetching routes from: ${targetUrl}`);
      try {
        const res = await fetch(targetUrl, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          console.log(`[WebBuilder] Routes fetched successfully:`, data.routes);
          setAvailableRoutes(Array.isArray(data.routes) ? data.routes : []);
        } else {
          console.warn(`[WebBuilder] Failed to fetch routes. Status: ${res.status}`);
        }
      } catch (e) {
        console.error(`[WebBuilder] Error fetching routes:`, e);
        setAvailableRoutes([]);
      }
    };
    fetchRoutes();
  }, [apiBase, selectedProject, user, manualReloadKey, previewReloadKey]);

  // Ask for system notification permissions on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  // Listen for play-notification events from BuilderChat
  useEffect(() => {
    const handlePlayNotification = (e: Event) => {
      const ce = e as CustomEvent<{ sound?: string }>;
      playNotificationSound(false, ce.detail?.sound);
    };
    window.addEventListener("play-notification", handlePlayNotification);
    return () =>
      window.removeEventListener("play-notification", handlePlayNotification);
  }, [playNotificationSound]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        routeDropdownRef.current &&
        !routeDropdownRef.current.contains(e.target as Node)
      ) {
        setRoutesOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Navigate iframe to a specific path
  const navigateIframe = useCallback(
    (path: string) => {
      if (!previewUrl) return;
      const normalizedPath = path.startsWith("/") ? path : `/${path}`;
      setIframeLoading(true);
      setIframePath(normalizedPath);
      setRouteInput(normalizedPath);
      setRoutesOpen(false);
    },
    [previewUrl],
  );

  const handleChatIdChange = useCallback(
    (newChatId: string | null) => {
      if (newChatId) {
        navigate(`/web/chat/${newChatId}`, { replace: true });
      } else {
        navigate("/web", { replace: true });
      }
    },
    [navigate],
  );

  const handleProjectSelectStart = useCallback((project: Project) => {
    setIsSwitchingProject(true);
    setIframePath("/");
    setRouteInput("/");
    setIframeLoading(true);
    setDeploymentReady(null);
  }, []);

  const handleProjectSelectError = useCallback(() => {
    setIsSwitchingProject(false);
  }, []);

  const handleProjectSelect = useCallback((project: Project) => {
    setSelectedProject(project);
    setIsSwitchingProject(false);
    localStorage.setItem("cobuild_last_project_id", project.id);
  }, []);

  const handleProjectCreate = useCallback(
    async (payload: {
      prompt?: string;
      repo_url?: string;
    }): Promise<Project | null> => {
      const newProject = await createProject(payload);
      await refetchProjects();
      return newProject;
    },
    [createProject, refetchProjects],
  );

  const handleProjectDelete = useCallback(
    async (id: string) => {
      const isCurrent = selectedProject?.id === id;
      if (isCurrent) {
        setIsDeleting(true);
      }
      try {
        await deleteProject(id);
      } finally {
        if (isCurrent) {
          setSelectedProject(null);
          localStorage.removeItem("cobuild_last_project_id");
          setIsDeleting(false);
        }
      }
    },
    [deleteProject, selectedProject],
  );

  // Auto-select last project from localStorage
  useEffect(() => {
    if (projectsLoading || selectedProject || projects.length === 0) return;
    const savedId = localStorage.getItem("cobuild_last_project_id");
    if (savedId) {
      const found = projects.find((p) => p.id === savedId);
      if (found) {
        setIsSwitchingProject(true);
        // Ensure the backend wakes up the project before firing the preview
        fetch(`${apiBase}/projects/${found.id}/select`, {
          method: "POST",
          credentials: "include",
        })
          .catch(() => {})
          .finally(() => handleProjectSelect(found));
      }
    }
  }, [
    projectsLoading,
    projects,
    selectedProject,
    handleProjectSelect,
    apiBase,
  ]);

  const handleRestart = useCallback(() => {
    sendMessage({ type: "restart" });
  }, [sendMessage]);

  const handleReloadPreview = useCallback(() => {
    if (!selectedProject?.id) return;
    toast({
      title: "⚡ Reloading Preview",
      description: "Requesting a refresh of the preview window.",
    });
    setManualReloadKey((k) => k + 1);
  }, [selectedProject?.id]);

  const handleDbRefreshPreview = useCallback(async () => {
    if (!selectedProject?.id) return;

    setIsRebuilding(true);
    const startLoad = performance.now();

    try {
      toast({
        title: "Rebuilding Cache...",
        description: "Fetching latest files from the database.",
      });

      // Clear the cache and remove .cache_ready marker
      await fetch(`${apiBase}/projects/${selectedProject.id}/clear-cache`, {
        method: "POST",
        credentials: "include",
      });

      // Re-prepare the cache directory by calling the select endpoint
      await fetch(`${apiBase}/projects/${selectedProject.id}/select`, {
        method: "POST",
        credentials: "include",
      });

      const duration = performance.now() - startLoad;
      toast({
        title: "⚡ Cache Rebuilt",
        description: `Loaded from DB in ${duration.toFixed(0)}ms`,
      });
    } catch (e: any) {
      console.error("Failed to rebuild cache:", e);
      toast({
        title: "Rebuild Failed",
        description: e.message || "An error occurred during the process.",
        variant: "destructive",
      });
    } finally {
      setIsRebuilding(false);
      setManualReloadKey((k) => k + 1);
    }
  }, [apiBase, selectedProject?.id]);

  const handleHardReloadPreview = useCallback(async () => {
    if (!selectedProject?.id) return;

    if (
      !window.confirm(
        "Are you sure you want to perform a hard reload?\n\nThis will sync from GitHub, then completely rebuild the project cache from scratch. This will take a bit of time.",
      )
    ) {
      return;
    }

    setIsSyncing(true);
    const startLoad = performance.now();

    try {
      toast({ title: "Syncing...", description: "Pulling latest from GitHub" });
      const syncRes = await fetch(
        `${apiBase}/projects/${selectedProject.id}/sync`,
        {
          method: "POST",
          credentials: "include",
        },
      );

      if (!syncRes.ok) {
        const errorData = await syncRes
          .json()
          .catch(() => ({ error: "Sync failed with no details" }));
        throw new Error(
          errorData.error || `Sync failed with status ${syncRes.status}`,
        );
      }

      toast({
        title: "Hard Reloading...",
        description: "Rebuilding project cache from DB",
      });

      // Clear the cache and remove .cache_ready marker
      await fetch(`${apiBase}/projects/${selectedProject.id}/clear-cache`, {
        method: "POST",
        credentials: "include",
      });

      // Re-prepare the cache directory by calling the select endpoint
      await fetch(`${apiBase}/projects/${selectedProject.id}/select`, {
        method: "POST",
        credentials: "include",
      });

      const duration = performance.now() - startLoad;
      toast({
        title: "⚡ Synced & Rebuilt",
        description: `Project fully rebuilt in ${duration.toFixed(0)}ms`,
      });
    } catch (e: any) {
      console.error("Failed to hard reload:", e);
      toast({
        title: "Hard Reload Failed",
        description: e.message || "An error occurred during the process.",
        variant: "destructive",
      });
    } finally {
      setIsSyncing(false);
      setManualReloadKey((k) => k + 1);
    }
  }, [apiBase, selectedProject?.id]);

  useEffect(() => {
    if (!cacheBustedPreviewUrl || !selectedProject) {
      setDeploymentReady(null);
      return;
    }
    setDeploymentReady(null);
    let cancelled = false;
    const check = async () => {
      try {
        await fetch(cacheBustedPreviewUrl, {
          method: "HEAD",
          mode: "no-cors",
          cache: "no-store",
        });
        if (!cancelled) setDeploymentReady(true);
      } catch {
        if (!cancelled) setDeploymentReady(false);
      }
    };
    check();
    return () => {
      cancelled = true;
    };
  }, [cacheBustedPreviewUrl, selectedProject?.id]);

  // Preview content shared between mobile and desktop
  const renderPreview = () => {
    if (!previewUrl) {
      return (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">
            Select a project to see the preview
          </p>
        </div>
      );
    }

    if (deploymentReady === false) {
      return (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
            <p className="text-sm font-medium text-foreground">
              Deployment in progress…
            </p>
            <p className="text-xs text-muted-foreground">
              Waiting for{" "}
              <span className="font-mono text-primary/80">{previewUrl}</span> to
              become available.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={handleReloadPreview}
            >
              <RefreshCw className="w-3 h-3 mr-1.5" /> Retry
            </Button>
          </div>
        </div>
      );
    }

    if (isSwitchingProject) {
      return (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
            <p className="text-sm font-medium text-foreground">
              Loading project…
            </p>
          </div>
        </div>
      );
    }

    if (deploymentReady === null) {
      return (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
            <p className="text-sm font-medium text-foreground">
              Preparing environment…
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="relative flex-1 flex items-center justify-center overflow-hidden p-2 sm:p-4">
        {iframeLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm">
            <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
            <p className="text-sm font-medium text-foreground">
              Loading preview…
            </p>
          </div>
        )}

        <div
          className={`relative bg-white transition-all duration-300 flex flex-col ${
            previewDevice === "desktop"
              ? "w-full h-full rounded-md overflow-hidden"
              : previewDevice === "tablet"
                ? "w-[768px] h-[1024px] max-h-[95%] border border-border rounded-xl shadow-2xl overflow-hidden"
                : "w-[375px] h-[812px] max-h-[90%] border-[8px] border-border rounded-[2.5rem] shadow-2xl overflow-hidden"
          }`}
        >
          <iframe
            ref={iframeRef}
            key={`${previewReloadKey}-${manualReloadKey}`}
            src={cacheBustedPreviewUrl as string}
            className={`flex-1 w-full h-full border-0 bg-white ${isResizing ? "pointer-events-none" : ""}`}
            title="Preview"
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            onLoad={() => {
              // The iframe HTML is loaded, but Vite streams hundreds of unbundled ESM modules.
              // We increase this fallback timeout significantly (25s) so we don't hide the
              // spinner prematurely. We will rely on the `route_metrics` postMessage from
              // preview.py to accurately clear the loading state once network activity settles!
              setTimeout(() => setIframeLoading(false), 25000);
            }}
          />
        </div>

        {/* Floating Error Bar */}
        {previewError && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 max-w-[90%] md:max-w-md w-full bg-destructive text-destructive-foreground p-3 rounded-lg shadow-lg border border-destructive-foreground/20 z-50 flex flex-col gap-2 animate-in slide-in-from-bottom-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold flex items-center gap-1.5">
                  <span className="bg-destructive-foreground/20 p-1 rounded-md text-[10px] uppercase tracking-wider">
                    Error
                  </span>
                  Preview Crashed
                </p>
                <p
                  className="text-xs mt-1 truncate opacity-90 font-mono"
                  title={previewError.message}
                >
                  {previewError.message}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="w-6 h-6 shrink-0 text-destructive-foreground hover:bg-destructive-foreground/20"
                onClick={() => setPreviewError(null)}
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Button
                size="sm"
                variant="secondary"
                className="flex-1 text-xs h-8 bg-background text-foreground hover:bg-background/90"
                onClick={() => {
                  const errorText = `I got this error in the preview:\n\n${previewError.message}\n${previewError.stack ? `\nStack trace:\n${previewError.stack}` : ""}\n\nPlease fix it.`;
                  window.dispatchEvent(
                    new CustomEvent("send-to-ai", { detail: errorText }),
                  );
                  setPreviewError(null);
                  if (isMobile) {
                    setMobileView("chat");
                    localStorage.setItem("cobuild_mobile_view", "chat");
                  }
                }}
              >
                <Bot className="w-3.5 h-3.5 mr-1.5" />
                Send to AI
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 text-xs h-8 border-destructive-foreground/20 hover:bg-destructive-foreground/10 text-destructive-foreground"
                onClick={handleReloadPreview}
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Reload
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Mobile layout
  if (isMobile) {
    return (
      <ThemeProvider defaultTheme="dark" storageKey="cobuild_theme">
        <div className="h-[100dvh] flex flex-col bg-background overflow-hidden">
          {/* Mobile Top Bar */}
          <header className="h-12 border-b border-border flex items-center justify-between px-3 bg-background/80 backdrop-blur-md shrink-0 relative z-50">
            <div className="flex items-center gap-2">
              <ProjectSelector
                selectedProject={selectedProject}
                onSelect={handleProjectSelect}
                onSelectStart={handleProjectSelectStart}
                onSelectError={handleProjectSelectError}
                projects={projects}
                loading={projectsLoading}
                onCreate={handleProjectCreate}
                onDelete={handleProjectDelete}
                onReload={refetchProjects}
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 overflow-x-auto min-w-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 shrink-0 ${soundEnabled ? "text-muted-foreground hover:text-foreground" : "text-muted-foreground/50 hover:text-muted-foreground"}`}
                onClick={toggleSound}
                title={
                  soundEnabled ? "Mute notifications" : "Enable notifications"
                }
              >
                {soundEnabled ? (
                  <Bell className="w-4 h-4" />
                ) : (
                  <BellOff className="w-4 h-4" />
                )}
              </Button>
              {selectedProject && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowDeployModal(true)}
                >
                  <Upload className="w-4 h-4" />
                </Button>
              )}
              {selectedProject &&
                ((selectedProject as any).user_id === user?.id ||
                  (selectedProject as any).shared_role === "owner") && (
                  <ShareProjectDialog
                    projectId={selectedProject.id}
                    projectName={selectedProject.name}
                  />
                )}
              </div>
              <div className="shrink-0">
                <ProfileDropdown />
              </div>
            </div>
          </header>

          {/* Mobile Toggle */}
          <div className="flex border-b border-border bg-card shrink-0">
            <button
              onClick={() => {
                setMobileView("chat");
                localStorage.setItem("cobuild_mobile_view", "chat");
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-all border-b-2 ${
                mobileView === "chat"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              AI Chat
            </button>
            <button
              onClick={() => {
                setMobileView("preview");
                localStorage.setItem("cobuild_mobile_view", "preview");
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-all border-b-2 ${
                mobileView === "preview"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Preview
            </button>
          </div>

          {/* Mobile Content - fills remaining space */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {isDeleting ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center space-y-3">
                  <Loader2 className="w-8 h-8 text-destructive animate-spin mx-auto" />
                  <p className="text-sm font-medium text-foreground">
                    Deleting project…
                  </p>
                </div>
              </div>
            ) : isSyncing ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center space-y-3">
                  <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
                  <p className="text-sm font-medium text-foreground">
                    Syncing from GitHub…
                  </p>
                </div>
              </div>
            ) : isRebuilding ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center space-y-3">
                  <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
                  <p className="text-sm font-medium text-foreground">
                    Rebuilding cache from Database…
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div
                  className={`flex-1 min-h-0 flex-col ${mobileView === "chat" ? "flex" : "hidden"}`}
                >
                  <ChatBuilder
                    projectId={selectedProject?.id}
                    userId={user?.id}
                    urlChatId={urlChatId}
                    onChatIdChange={handleChatIdChange}
                    initialPrompt={coopPrompt ?? undefined}
                    onReloadPreview={handleReloadPreview}
                    currentRoute={iframePath}
                  />
                </div>
                <div
                  className={`flex-1 min-h-0 flex-col ${mobileView === "preview" ? "flex" : "hidden"}`}
                >
                  {renderPreview()}
                </div>
              </>
            )}
          </div>
        </div>
        {showDeployModal && selectedProject && (
          <DeployModal
            projectId={selectedProject.id}
            onClose={() => setShowDeployModal(false)}
          />
        )}
      </ThemeProvider>
    );
  }

  // Desktop layout
  return (
    <ThemeProvider defaultTheme="dark" storageKey="cobuild_theme">
      <div className="h-screen flex bg-background overflow-hidden">
        {/* Left Sidebar with Tabs */}
        <aside
          style={{ width: sidebarWidth, minWidth: 200 }}
          className="border-r border-border bg-card flex flex-col shrink-0 h-full relative z-20"
        >
          <ChatBuilder
            projectId={selectedProject?.id}
            userId={user?.id}
            urlChatId={urlChatId}
            onChatIdChange={handleChatIdChange}
            initialPrompt={coopPrompt ?? undefined}
            onReloadPreview={handleReloadPreview}
            currentRoute={iframePath}
            projectSelectorNode={
              <ProjectSelector
                selectedProject={selectedProject}
                onSelect={handleProjectSelect}
                onSelectStart={handleProjectSelectStart}
                onSelectError={handleProjectSelectError}
                projects={projects}
                loading={projectsLoading}
                onCreate={handleProjectCreate}
                onDelete={handleProjectDelete}
                onReload={refetchProjects}
              />
            }
          />
        </aside>

        {/* Resize Handle */}
        <div
          className="w-1 cursor-col-resize hover:bg-primary/30 active:bg-primary/50 transition-colors shrink-0 relative z-30"
          onMouseDown={(e) => {
            e.preventDefault();
            isDragging.current = true;
            setIsResizing(true);
            const startX = e.clientX;
            const startWidth = sidebarWidth;
            const onMouseMove = (ev: MouseEvent) => {
              if (!isDragging.current) return;
              const newWidth = Math.max(
                200,
                startWidth + (ev.clientX - startX),
              );
              setSidebarWidth(newWidth);
            };
            const onMouseUp = () => {
              isDragging.current = false;
              setIsResizing(false);
              document.removeEventListener("mousemove", onMouseMove);
              document.removeEventListener("mouseup", onMouseUp);
            };
            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseup", onMouseUp);
          }}
        />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-muted/10 p-2 sm:p-3">
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background border border-border rounded-xl shadow-lg relative">
            {/* Unified Top Bar */}
            <header className="h-12 border-b border-[var(--toolbar-border)] bg-[var(--toolbar-bg)] flex items-center justify-between px-3 shrink-0 min-w-0 transition-colors duration-300 z-10">
            {/* LEFT: Project Settings, Notes, Code */}
            <div className="flex items-center gap-1 shrink-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 mr-2 ${
                  connected ? "bg-green-500" : "bg-red-500 animate-pulse"
                }`}
                title={connected ? "Connected to Preview" : "Connecting to Preview..."}
              />
              {selectedProject && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 shrink-0 text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)] hover:bg-[var(--toolbar-element-bg)] transition-colors"
                    onClick={() => setShowSettingsModal(true)}
                    title="Project Settings"
                  >
                    <Settings className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`w-8 h-8 shrink-0 transition-colors ${showNotes ? "bg-[var(--toolbar-active-bg)] text-[var(--toolbar-icon-hover)]" : "text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)] hover:bg-[var(--toolbar-element-bg)]"}`}
                    onClick={() => {
                      setShowNotes((v) => !v);
                      setShowEditor(false);
                    }}
                    title="Toggle project notes"
                  >
                    <FileText className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`w-8 h-8 shrink-0 transition-colors ${showEditor ? "bg-[var(--toolbar-active-bg)] text-[var(--toolbar-icon-hover)]" : "text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)] hover:bg-[var(--toolbar-element-bg)]"}`}
                    onClick={() => {
                      setShowEditor((v) => !v);
                      setShowNotes(false);
                    }}
                    title="Toggle code editor"
                  >
                    <Code className="w-4 h-4" />
                  </Button>
                </>
              )}
            </div>

            {/* MIDDLE: Home, URL, view */}
            <div className="flex-1 flex items-center justify-center gap-4 min-w-0 px-2">
              <div
                className="relative flex items-center shrink-0"
                ref={routeDropdownRef}
              >
                <button
                  type="button"
                  onClick={() => navigateIframe("/")}
                  className="h-7 w-7 flex items-center justify-center mr-1.5 bg-[var(--toolbar-element-bg)] border border-[var(--toolbar-border)] rounded text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)] hover:bg-[var(--toolbar-active-bg)] transition-colors shrink-0"
                  title="Go to home"
                >
                  <Home className="w-3.5 h-3.5" />
                </button>
                <form
                  className="flex items-center"
                  onSubmit={(e) => {
                    e.preventDefault();
                    navigateIframe(routeInput);
                  }}
                >
                  <input
                    type="text"
                    value={routeInput}
                    onChange={(e) => setRouteInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        navigateIframe(routeInput);
                      }
                    }}
                    className="h-7 w-48 text-xs font-mono bg-[var(--toolbar-element-bg)] border border-[var(--toolbar-border)] rounded-l px-2 text-[var(--toolbar-text)] focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
                    title="Current route – type and press Enter to navigate"
                  />
                </form>
                <button
                  type="button"
                  onClick={() => setRoutesOpen((o) => !o)}
                  className="h-7 px-1 bg-[var(--toolbar-element-bg)] border border-l-0 border-[var(--toolbar-border)] rounded-r text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)] hover:bg-[var(--toolbar-active-bg)] transition-colors"
                  title="Browse routes"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {routesOpen && availableRoutes.length > 0 && (
                  <div className="absolute top-full left-0 mt-1 z-50 bg-[var(--ui-popover-bg)] border border-[var(--ui-input-border)] rounded-md shadow-md min-w-[200px] max-h-48 overflow-y-auto">
                    {availableRoutes.map((route) => (
                      <button
                        key={route}
                        type="button"
                        onClick={() => navigateIframe(route)}
                        className={`w-full text-left px-3 py-1.5 text-xs font-mono hover:bg-[var(--ui-btn-secondary-hover)] transition-colors ${
                          route === iframePath
                            ? "bg-[var(--ui-btn-ghost-hover-bg)] text-[var(--ui-btn-primary-bg)] font-medium"
                            : "text-[var(--ui-input-text)]"
                        }`}
                      >
                        {route}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center bg-[var(--toolbar-element-bg)] p-0.5 rounded-md border border-[var(--toolbar-border)] shrink-0 transition-colors">
                <button
                  onClick={() => setPreviewDevice("desktop")}
                  className={`p-1 rounded-sm transition-colors ${previewDevice === "desktop" ? "bg-[var(--toolbar-active-bg)] shadow-sm text-[var(--toolbar-icon-hover)]" : "text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)]"}`}
                  title="Desktop view"
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPreviewDevice("tablet")}
                  className={`p-1 rounded-sm transition-colors ${previewDevice === "tablet" ? "bg-[var(--toolbar-active-bg)] shadow-sm text-[var(--toolbar-icon-hover)]" : "text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)]"}`}
                  title="Tablet view"
                >
                  <Tablet className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPreviewDevice("mobile")}
                  className={`p-1 rounded-sm transition-colors ${previewDevice === "mobile" ? "bg-[var(--toolbar-active-bg)] shadow-sm text-[var(--toolbar-icon-hover)]" : "text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)]"}`}
                  title="Mobile view"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* RIGHT: refresh, deploy, share, git, profiledropdown */}
            <div className="flex items-center gap-1 shrink-0">
              <ThemeToggle />
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 shrink-0 ${soundEnabled ? "text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)]" : "text-[var(--toolbar-icon)]/50 hover:text-[var(--toolbar-icon)]"}`}
                onClick={toggleSound}
                title={soundEnabled ? "Mute notifications" : "Enable notifications"}
              >
                {soundEnabled ? (
                  <Bell className="w-4 h-4" />
                ) : (
                  <BellOff className="w-4 h-4" />
                )}
              </Button>
              <div className="w-px h-5 shrink-0 bg-border mx-1" />

              {selectedProject && (
                <>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-8 h-8 shrink-0 text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)] hover:bg-[var(--toolbar-element-bg)] transition-colors"
                        title="Refresh options"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-48 p-1 border-[var(--ui-input-border)] bg-[var(--ui-popover-bg)] shadow-lg" align="end">
                      <div className="flex flex-col gap-0.5">
                        <button onClick={handleReloadPreview} className="flex items-center gap-2 px-2 py-1.5 text-xs rounded-md hover:bg-[var(--ui-btn-secondary-hover)] transition-colors text-[var(--ui-input-text)]">
                          <RefreshCw className="w-3.5 h-3.5" /> Reload Preview
                        </button>
                        <button onClick={handleDbRefreshPreview} className="flex items-center gap-2 px-2 py-1.5 text-xs rounded-md hover:bg-[var(--ui-btn-secondary-hover)] transition-colors text-[var(--ui-input-text)]">
                          <Database className="w-3.5 h-3.5" /> Rebuild Cache
                        </button>
                        <button onClick={handleHardReloadPreview} className="flex items-center gap-2 px-2 py-1.5 text-xs rounded-md hover:bg-[var(--ui-btn-destructive-hover-bg)] hover:text-[var(--ui-btn-destructive-text)] transition-colors text-[var(--ui-btn-destructive-text)]">
                          <RotateCw className="w-3.5 h-3.5" /> Hard Reload
                        </button>
                      </div>
                    </PopoverContent>
                  </Popover>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 shrink-0 text-xs gap-1.5 ml-1 bg-[var(--toolbar-element-bg)] border-[var(--toolbar-border)] text-[var(--toolbar-text)] hover:bg-[var(--toolbar-active-bg)]"
                    disabled={showDeployModal}
                    onClick={() => setShowDeployModal(true)}
                  >
                    <Upload className="w-3 h-3" />
                    Deploy
                  </Button>
                  
                  {((selectedProject as any).user_id === user?.id ||
                    (selectedProject as any).shared_role === "owner") && (
                    <div className="shrink-0 ml-1">
                      <ShareProjectDialog
                        projectId={selectedProject.id}
                        projectName={selectedProject.name}
                      />
                    </div>
                  )}
                </>
              )}
              
              <div className="shrink-0 ml-1">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-[var(--toolbar-icon)] hover:text-[var(--toolbar-icon-hover)] hover:bg-[var(--toolbar-element-bg)] transition-colors">
                      <Github className="w-4 h-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80 p-2 border-[var(--ui-input-border)] bg-[var(--ui-popover-bg)]" align="end">
                    <div className="grid gap-1">
                      <p className="text-xs font-medium text-[var(--ui-input-text)] opacity-70 px-2 py-1">
                        Git Integration
                      </p>
                      {selectedProject?.repo_url && (
                        <a
                          href={selectedProject.repo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 px-2 py-1.5 text-xs bg-[var(--ui-btn-secondary-bg)] rounded-md hover:bg-[var(--ui-btn-secondary-hover)] transition-colors mb-1 group text-[var(--ui-input-text)]"
                        >
                          <Github className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate flex-1">
                            {selectedProject.repo_url.replace(
                              /^https?:\/\/github.com\//,
                              "",
                            )}
                          </span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-50 group-hover:opacity-100 transition-opacity" />
                        </a>
                      )}
                      {githubConnected ? (
                  !selectedProject?.repo_url ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start gap-2 text-xs text-[var(--ui-input-text)] hover:bg-[var(--ui-btn-secondary-hover)]"
                      onClick={handleTransfer}
                      disabled={
                        !selectedProject ||
                        ((selectedProject as any).user_id !== user?.id &&
                          (selectedProject as any).shared_role !== "owner")
                      }
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      Create on GitHub
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="justify-start gap-2 text-xs text-[var(--ui-input-text)] hover:bg-[var(--ui-btn-secondary-hover)]"
                      onClick={handlePushToGit}
                      disabled={
                        !selectedProject ||
                        ((selectedProject as any).user_id !== user?.id &&
                          (selectedProject as any).shared_role !== "owner")
                      }
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Push to GitHub
                    </Button>
                  )
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="justify-start gap-2 text-xs text-[var(--ui-input-text)] hover:bg-[var(--ui-btn-secondary-hover)]"
                          onClick={handleConnectGitHub}
                        >
                          <Github className="w-3.5 h-3.5" />
                          Connect GitHub
                        </Button>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="w-px h-5 shrink-0 bg-border mx-1" />
              <div className="shrink-0">
                <ProfileDropdown />
              </div>
            </div>
          </header>

        {/* Canvas - Preview + Terminal */}
        <main className="flex-1 bg-muted/30 flex flex-col overflow-hidden">

          {/* Preview or Editor */}
          {isDeleting ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-3">
                <Loader2 className="w-8 h-8 text-destructive animate-spin mx-auto" />
                <p className="text-sm font-medium text-foreground">
                  Deleting project…
                </p>
              </div>
            </div>
          ) : isSyncing ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-3">
                <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
                <p className="text-sm font-medium text-foreground">
                  Syncing from GitHub…
                </p>
              </div>
            </div>
          ) : isRebuilding ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-3">
                <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
                <p className="text-sm font-medium text-foreground">
                  Rebuilding cache from Database…
                </p>
              </div>
            </div>
          ) : (
            <>
              <div
                className={`flex-1 min-h-0 ${showEditor ? "block" : "hidden"}`}
              >
                <EditorPage embedded defaultProject={selectedProject} />
              </div>
              <div
                className={`flex-1 min-h-0 ${showNotes ? "block" : "hidden"}`}
              >
                {selectedProject && (
                  <ProjectNotes projectId={selectedProject.id} />
                )}
              </div>
              <div
                className={`flex-1 min-h-0 flex-col ${!showEditor && !showNotes ? "flex" : "hidden"}`}
              >
                {renderPreview()}
              </div>
            </>
          )}
        </main>
          </div>
      </div>

      {showDeployModal && selectedProject && (
        <DeployModal
          projectId={selectedProject.id}
          onClose={() => setShowDeployModal(false)}
        />
      )}
      {showSettingsModal && selectedProject && (
        <ProjectSettingsDialog
          projectId={selectedProject.id}
          open={showSettingsModal}
          onOpenChange={setShowSettingsModal}
        />
      )}
      </div>
    </ThemeProvider>
  );
};

export default WebBuilder;
