import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronDown,
  FolderOpen,
  Loader2,
  Trash2,
  Plus,
  Send,
  X,
  GitBranch,
  MessageSquare,
  Search,
  Check,
  Lock,
  Settings,
  Share2,
  UserPlus,
  RefreshCw,
} from "lucide-react";
import { Project } from "@/hooks/use-projects";
import { toast } from "@/hooks/use-toast";
import { useApiConfig } from "@/lib/api-config";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useAuth } from "@/lib/auth";
import { io } from "socket.io-client";

interface Branch {
  name: string;
  commit: {
    sha: string;
    url: string;
  };
}

interface ProjectSelectorProps {
  selectedProject: Project | null;
  onSelect: (project: Project) => void;
  onSelectStart?: (project: Project) => void;
  onSelectError?: () => void;
  projects?: Project[];
  loading?: boolean;
  onCreate?: (payload: {
    prompt?: string;
    repo_url?: string;
    branch?: string;
  }) => Promise<Project | null>;
  onDelete?: (id: string) => Promise<void>;
  onReload?: () => void;
}

const ProjectSelector = ({
  selectedProject,
  onSelect,
  onSelectStart,
  onSelectError,
  projects = [],
  loading = false,
  onCreate,
  onDelete,
  onReload,
}: ProjectSelectorProps) => {
  const { apiBase } = useApiConfig();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createMode, setCreateMode] = useState<"prompt" | "github" | null>(
    null,
  );
  const [prompt, setPrompt] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [repos, setRepos] = useState<any[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [githubConnected, setGithubConnected] = useState(false);
  const [repoOpen, setRepoOpen] = useState(false);
  const [repoSearch, setRepoSearch] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [shareRole, setShareRole] = useState("editor");
  const [projectToShare, setProjectToShare] = useState<Project | null>(null);
  const [sharing, setSharing] = useState(false);
  const [projectToRename, setProjectToRename] = useState<Project | null>(null);
  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [createProgress, setCreateProgress] = useState("");

  useEffect(() => {
    // Heartbeat to prevent server-side garbage collection
    if (!selectedProject) return;

    const pingServer = () => {
      fetch(`${apiBase}/projects/${selectedProject.id}/heartbeat`, {
        method: "POST",
        credentials: "include",
      }).catch(() => {});
    };

    pingServer(); // Ping immediately upon selection
    const interval = setInterval(pingServer, 5 * 60 * 1000); // Ping every 5 minutes

    return () => clearInterval(interval);
  }, [selectedProject, apiBase]);

  useEffect(() => {
    if (!creating || !user) return;

    const socket = io(apiBase.replace(/\/$/, ""), {
      path: "/ws",
      transports: ["websocket", "polling"],
    });

    socket.on("project_progress", (data: any) => {
      if (data.user_id === user.id) {
        setCreateProgress(data.message);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [creating, user, apiBase]);

  useEffect(() => {
    if (createMode === "github") {
      fetchRepos();
    }
  }, [createMode]);

  useEffect(() => {
    const fetchBranches = async () => {
      if (
        !repoUrl ||
        createMode !== "github" ||
        !repoUrl.includes("github.com")
      )
        return;

      setLoadingBranches(true);
      try {
        const url = new URL(`${apiBase}/deploy/branches`);
        url.searchParams.append("repo_url", repoUrl);

        const res = await fetch(url.toString(), {
          credentials: "include",
        });

        if (res.ok) {
          const data = await res.json();
          setBranches(data);
          const names = data.map((b: Branch) => b.name);
          if (!names.includes(branch)) {
            if (names.includes("main")) setBranch("main");
            else if (names.includes("master")) setBranch("master");
            else if (names.length > 0) setBranch(names[0]);
          }
        } else {
          setBranches([]);
        }
      } catch (e) {
        setBranches([]);
      } finally {
        setLoadingBranches(false);
      }
    };

    const timer = setTimeout(fetchBranches, 500);
    return () => clearTimeout(timer);
  }, [repoUrl, createMode, apiBase]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchRepos = async () => {
    setLoadingRepos(true);
    try {
      const res = await fetch(`${apiBase}/git/github/repos`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setRepos(data.repos || []);
        setGithubConnected(true);
      } else {
        setGithubConnected(false);
      }
    } catch (e) {
      console.error("Failed to fetch repos", e);
    } finally {
      setLoadingRepos(false);
    }
  };

  const handleRename = async () => {
    if (!projectToRename || !newName.trim()) return;
    setRenaming(true);
    try {
      const res = await fetch(
        `${apiBase}/projects/${projectToRename.id}/rename`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newName.trim() }),
          credentials: "include",
        },
      );

      if (!res.ok) throw new Error("Failed to rename project");

      toast({ title: "Success", description: "Project renamed successfully" });
      setProjectToRename(null);
      setNewName("");
      window.location.reload(); // Refresh to show new name
    } catch (e) {
      console.error("Rename failed", e);
      toast({
        title: "Error",
        description: "Failed to rename project",
        variant: "destructive",
      });
    } finally {
      setRenaming(false);
    }
  };

  const handleCreate = async () => {
    if (!onCreate) return;
    if (createMode === "prompt" && !prompt.trim()) return;
    if (createMode === "github" && !repoUrl.trim()) return;
    setCreating(true);
    setCreateProgress("");
    const payload =
      createMode === "github"
        ? { repo_url: repoUrl.trim(), branch }
        : { prompt: prompt.trim() };
    const newProject = await onCreate(payload);
    setCreating(false);
    setPrompt("");
    setRepoUrl("");
    setCreateMode(null);
    setCreateOpen(false);
    setOpen(false);
    if (newProject) {
      try {
        const audio = new Audio("/response_received.mp3");
        audio.volume = 0.5;
        audio.play().catch(() => {});
      } catch (e) {}
      onSelect(newProject);
    }
  };

  const resetCreateDialog = () => {
    setCreateOpen(false);
    setCreateMode(null);
    setPrompt("");
    setRepoUrl("");
    setBranch("main");
    setBranches([]);
    setCreateProgress("");
  };

  const handleDelete = async (id: string) => {
    if (!onDelete) return;
    await onDelete(id);
    setDeletingId(null);
  };

  const searchUsers = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const res = await fetch(
        `${apiBase}/users/search?q=${encodeURIComponent(searchQuery)}`,
        {
          credentials: "include",
        },
      );
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (error) {
      console.error("Failed to search users", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleShare = async (userEmail: string) => {
    if (!projectToShare || !userEmail.trim()) return;
    setSharing(true);
    try {
      const res = await fetch(
        `${apiBase}/projects/${projectToShare.id}/share`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: userEmail,
            target_email: userEmail,
            role: shareRole,
          }),
          credentials: "include",
        },
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to share project");
      }

      toast({
        title: "Invitation sent",
        description: `Shared successfully with ${userEmail}`,
      });
    } catch (e: any) {
      console.error("Failed to share project", e);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSharing(false);
    }
  };

  const filteredRepos = repos.filter((r) =>
    r.name.toLowerCase().includes(repoSearch.toLowerCase()),
  );

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
          className="gap-2 text-xs font-mono text-[var(--ui-input-text)] hover:text-[var(--ui-input-text)] bg-[var(--ui-btn-secondary-bg)] hover:bg-[var(--ui-btn-secondary-hover)] border border-[var(--ui-input-border)] max-w-[200px] h-8 rounded-lg transition-colors"
          >
            <div className="w-5 h-5 rounded bg-primary/15 flex items-center justify-center shrink-0">
              <FolderOpen className="w-3 h-3 text-primary" />
            </div>
            <span className="truncate">
              {selectedProject?.name ?? "Select project"}
            </span>
            <ChevronDown className="w-3 h-3 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-72 p-1.5 rounded-xl shadow-2xl shadow-black/30 bg-[var(--ui-popover-bg)] border-[var(--ui-input-border)] transition-colors"
        >
          <div className="flex items-center justify-between px-2 pt-1 pb-1.5 mb-1 border-b border-[var(--ui-input-border)] transition-colors">
            <span className="text-xs font-semibold text-[var(--ui-btn-ghost-text)] transition-colors">
              Your Projects
            </span>
            {onReload && (
              <Button
                variant="ghost"
                size="icon"
                className="w-5 h-5 text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-ghost-hover-bg)] transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  onReload();
                }}
                disabled={loading}
                title="Reload Projects"
              >
                <RefreshCw
                  className={`w-3 h-3 ${loading ? "animate-spin" : ""}`}
                />
              </Button>
            )}
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--ui-btn-ghost-text)]" />
            </div>
          ) : projects.length === 0 ? (
            <p className="text-xs text-[var(--ui-btn-ghost-text)] text-center py-4 transition-colors">
              No projects found
            </p>
          ) : (
            <div className="max-h-60 overflow-y-auto">
              {projects.map((p) =>
                deletingId === p.id ? (
                  <div
                    key={p.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md bg-[var(--ui-btn-destructive-bg)] transition-colors"
                  >
                  <span className="text-xs text-[var(--ui-btn-destructive-text)] truncate transition-colors">
                      Delete {p.name}?
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                      className="w-6 h-6 text-[var(--ui-btn-destructive-text)] hover:bg-[var(--ui-btn-destructive-hover-bg)] transition-colors"
                        onClick={() => handleDelete(p.id)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                      className="w-6 h-6 text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-ghost-hover-bg)] transition-colors"
                        onClick={() => setDeletingId(null)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    key={p.id}
                    className="group flex items-center gap-2 w-full"
                  >
                    <button
                      onClick={() => {
                        if (selectedProject && selectedProject.id === p.id) {
                          setOpen(false);
                          return;
                        }
                        if (selectedProject) {
                          fetch(
                            `${apiBase}/projects/${selectedProject.id}/stop`,
                            {
                              method: "POST",
                              credentials: "include",
                            },
                          ).catch(() => {});
                        }
                        setOpen(false);

                        const startLoad = performance.now();
                        if (onSelectStart) onSelectStart(p);
                        toast({
                          title: "Loading Project...",
                          description:
                            "Preparing project files. This may take a moment.",
                        });

                        fetch(`${apiBase}/projects/${p.id}/select`, {
                          method: "POST",
                          credentials: "include",
                        })
                          .then((res) => {
                            if (!res.ok) {
                              return res.json().then((err) => {
                                throw new Error(
                                  err.error || "Failed to select project",
                                );
                              });
                            }
                            return res.json();
                          })
                          .then(() => {
                            const duration = performance.now() - startLoad;
                            if (user?.role === "admin") {
                              toast({
                                title: "✅ Project Ready",
                                description: `Project loaded in ${duration.toFixed(0)}ms. Preview will now update.`,
                              });
                            }
                            onSelect(p); // Call onSelect ONLY after the backend is ready
                          })
                          .catch((e) => {
                            if (onSelectError) onSelectError();
                            toast({
                              title: "❌ Error Loading Project",
                              description: e.message,
                              variant: "destructive",
                            });
                          });
                      }}
                      className={`flex-1 flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-colors min-w-0 ${
                        selectedProject?.id === p.id
                      ? "bg-[var(--ui-btn-ghost-hover-bg)] text-[var(--ui-btn-primary-bg)]"
                      : "text-[var(--ui-input-text)] hover:bg-[var(--ui-btn-secondary-hover)]"
                      }`}
                    >
                      <div className="w-5 h-5 rounded bg-primary/10 flex items-center justify-center shrink-0">
                        <FolderOpen className="w-3 h-3 text-primary" />
                      </div>
                      <span className="truncate">{p.name}</span>
                      {selectedProject?.id === p.id && (
                        <Check className="w-3 h-3 text-primary shrink-0 ml-auto" />
                      )}
                    </button>
                    {((p as any).user_id === user?.id ||
                      (p as any).shared_role === "owner") && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Share Project"
                    className="w-6 h-6 opacity-0 group-hover:opacity-100 text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-primary-bg)] hover:bg-[var(--ui-btn-ghost-hover-bg)] shrink-0 transition-all"
                        onClick={(e) => {
                          e.stopPropagation();
                          setProjectToShare(p);
                          setProjectToRename(p);
                          setNewName(p.name);
                          setShareRole("editor");
                          setShareOpen(true);
                          setOpen(false);
                        }}
                      >
                        <Share2 className="w-3 h-3" />
                      </Button>
                    )}
                    {((p as any).user_id === user?.id ||
                      (p as any).shared_role === "owner") && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Project Settings"
                    className="w-6 h-6 opacity-0 group-hover:opacity-100 text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-primary-bg)] hover:bg-[var(--ui-btn-ghost-hover-bg)] shrink-0 transition-all"
                        onClick={(e) => {
                          e.stopPropagation();
                          setProjectToShare(p);
                          setProjectToRename(p);
                          setNewName(p.name);
                          setShareRole("editor");
                          setShareOpen(true);
                          setOpen(false);
                        }}
                      >
                        <Settings className="w-3 h-3" />
                      </Button>
                    )}
                    {onDelete &&
                      ((p as any).user_id === user?.id ||
                        (p as any).shared_role === "owner") && (
                        <Button
                          variant="ghost"
                          size="icon"
                      className="w-6 h-6 opacity-0 group-hover:opacity-100 text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-destructive-text)] hover:bg-[var(--ui-btn-destructive-hover-bg)] shrink-0 transition-all"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingId(p.id);
                          }}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                  </div>
                ),
              )}
            </div>
          )}

          {onCreate && <div className="h-px bg-[var(--ui-input-border)] my-1 transition-colors" />}

          {onCreate && (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2 text-xs text-[var(--ui-input-text)] hover:bg-[var(--ui-btn-secondary-hover)] hover:text-[var(--ui-input-text)] h-8 transition-colors"
                onClick={() => {
                  setCreateMode("github");
                  setLoadingRepos(true);
                  setCreateOpen(true);
                  setOpen(false);
                }}
              >
                <GitBranch className="w-3.5 h-3.5" /> Import from GitHub
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2 text-xs text-foreground hover:bg-secondary h-8"
                onClick={() => {
                  setCreateMode("prompt");
                  setCreateOpen(true);
                  setOpen(false);
                }}
              >
                <Plus className="w-3.5 h-3.5" /> New Project
              </Button>
            </>
          )}
        </PopoverContent>
      </Popover>

      {/* New Project Dialog */}
      <Dialog
        open={createOpen}
        onOpenChange={(v) => {
          if (!creating) {
            if (!v) resetCreateDialog();
          }
        }}
      >
      <DialogContent className="sm:max-w-md bg-[var(--ui-popover-bg)] border-[var(--ui-input-border)] transition-colors">
          <DialogHeader>
          <DialogTitle className="text-[var(--ui-input-text)] transition-colors">
              {createMode === "github" ? "Import from GitHub" : "New Project"}
            </DialogTitle>
          </DialogHeader>
          {creating ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <div className="text-center space-y-1">
              <p className="text-sm text-[var(--ui-btn-ghost-text)] transition-colors">
                  {createProgress ||
                    (createMode === "github"
                      ? "Importing…"
                      : "Creating project…")}
                </p>
              <p className="text-xs text-[var(--ui-btn-ghost-text)] opacity-75 transition-colors">
                  This may take up to a few minutes
                </p>
              </div>
            </div>
          ) : createMode === "github" ? (
            <div className="space-y-4">
              {loadingRepos ? (
                <div className="flex justify-center py-4">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--ui-btn-ghost-text)]" />
                </div>
              ) : !githubConnected ? (
                <div className="text-center py-4 space-y-3">
              <p className="text-sm text-[var(--ui-btn-ghost-text)] transition-colors">
                    Connect GitHub to import repositories.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setOpen(false);
                      setCreateOpen(false);
                      navigate("/profile");
                    }}
                  >
                    Go to Profile
                  </Button>
                </div>
              ) : (
                <>
                  {repos.length > 0 && (
                    <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--ui-btn-ghost-text)] transition-colors">
                        Select Repository
                      </label>
                      <Popover open={repoOpen} onOpenChange={setRepoOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={repoOpen}
                            className="w-full justify-between font-normal"
                          >
                            {repoUrl
                              ? repos.find((r) => r.url === repoUrl)?.name
                              : "Select a repository..."}
                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          className="w-[var(--radix-popover-trigger-width)] p-0"
                          align="start"
                        >
                      <div className="flex items-center border-b border-[var(--ui-input-border)] px-3 transition-colors">
                            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                            <input
                          className="flex h-10 w-full rounded-md bg-transparent py-3 text-[var(--ui-input-text)] text-sm outline-none placeholder-[var(--ui-btn-ghost-text)] disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                              placeholder="Search repositories..."
                              value={repoSearch}
                              onChange={(e) => setRepoSearch(e.target.value)}
                            />
                          </div>
                          <div className="max-h-[200px] overflow-y-auto p-1">
                            {filteredRepos.length === 0 ? (
                          <p className="p-2 text-sm text-[var(--ui-btn-ghost-text)] text-center transition-colors">
                                No repositories found.
                              </p>
                            ) : (
                              filteredRepos.map((repo) => (
                                <div
                                  key={repo.url}
                              className={`relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-[var(--ui-btn-secondary-hover)] hover:text-[var(--ui-input-text)] ${
                                    repoUrl === repo.url
                                  ? "bg-[var(--ui-btn-ghost-hover-bg)] text-[var(--ui-btn-primary-bg)]"
                                  : "text-[var(--ui-input-text)]"
                                  }`}
                                  onClick={() => {
                                    setRepoUrl(repo.url);
                                    setRepoOpen(false);
                                  }}
                                >
                                  <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="font-medium truncate">
                                        {repo.name}
                                      </span>
                                      {repo.private && (
                                    <Lock className="h-3 w-3 text-[var(--ui-btn-ghost-text)]" />
                                      )}
                                    </div>
                                    {repo.description && (
                                  <p className="text-xs text-[var(--ui-btn-ghost-text)] truncate transition-colors">
                                        {repo.description}
                                      </p>
                                    )}
                                  </div>
                                  {repoUrl === repo.url && (
                                    <Check className="ml-auto h-4 w-4" />
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        </PopoverContent>
                      </Popover>
                      <div className="relative py-1">
                        <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-[var(--ui-input-border)] transition-colors" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-[var(--ui-popover-bg)] px-2 text-[var(--ui-btn-ghost-text)] transition-colors">
                            Or enter URL
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                  <Input
                    placeholder="https://github.com/user/repo"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    autoFocus={repos.length === 0}
                  />

                  <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--ui-btn-ghost-text)] transition-colors">
                      Branch
                    </label>
                    {loadingBranches ? (
                  <div className="flex items-center gap-2 h-10 px-3 rounded-md border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] text-sm text-[var(--ui-btn-ghost-text)] transition-colors">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span className="text-xs">Loading branches...</span>
                      </div>
                    ) : branches.length > 0 ? (
                      <Select value={branch} onValueChange={setBranch}>
                    <SelectTrigger className="bg-[var(--ui-input-bg)] border-[var(--ui-input-border)] text-[var(--ui-input-text)] transition-colors">
                          <SelectValue placeholder="Select branch" />
                        </SelectTrigger>
                    <SelectContent className="bg-[var(--ui-popover-bg)] border-[var(--ui-input-border)] transition-colors">
                          {branches.map((b) => (
                            <SelectItem key={b.name} value={b.name}>
                              {b.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        placeholder="main"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                      />
                    )}
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={resetCreateDialog}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleCreate}
                      disabled={!repoUrl.trim()}
                      className="gap-1.5"
                    >
                      <GitBranch className="w-3.5 h-3.5" /> Import
                    </Button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <Textarea
                placeholder="Describe your project — what it does, the tech stack, key features…"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
            className="min-h-[120px] text-sm resize-y bg-[var(--ui-input-bg)] border-[var(--ui-input-border)] text-[var(--ui-input-text)] placeholder-[var(--ui-btn-ghost-text)] transition-colors"
                autoFocus
              />
              <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--ui-btn-ghost-text)] transition-colors">
                  Try an example:
                </p>
                <div className="grid gap-1">
                  {[
                    "A modern webshop for a clothing brand with a minimalist design",
                    "A blog for a travel photographer showcasing high-quality images",
                    "a prompt engine, that i can prompt on the left and have a tradingview chart on the right.",
                    "Create a project manager, with cards for each project, that is also connected to my git and to my DB. with the /backend being a python backend running on flask for railways",
                  ].map((example) => (
                    <button
                      key={example}
                      onClick={() => setPrompt(example)}
                  className="text-xs text-left text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-input-text)] px-2 py-1.5 rounded hover:bg-[var(--ui-btn-secondary-hover)] transition-colors truncate"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={resetCreateDialog}>
                  Cancel
                </Button>
                <Button
                  onClick={handleCreate}
                  disabled={!prompt.trim()}
                  className="gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" /> Create
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Share Project Dialog */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
    <DialogContent className="sm:max-w-md bg-[var(--ui-popover-bg)] border-[var(--ui-input-border)] transition-colors">
          <DialogHeader>
        <DialogTitle className="text-[var(--ui-input-text)] transition-colors">Project Settings</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="space-y-2">
          <label className="text-sm font-medium text-[var(--ui-input-text)] transition-colors">Project Name</label>
              <div className="flex gap-2">
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Project Name"
                />
                <Button
                  size="icon"
                  onClick={handleRename}
                  disabled={
                    renaming ||
                    !newName.trim() ||
                    newName === projectToShare?.name
                  }
                >
                  {renaming ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

        <div className="h-px bg-[var(--ui-input-border)] transition-colors" />

            <div className="space-y-4">
              <h4 className="text-sm font-medium">Share Project</h4>
          <div className="flex gap-2 text-[var(--ui-input-text)]">
                <Input
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") searchUsers();
                  }}
                />
                <Button onClick={() => searchUsers()} disabled={isSearching}>
                  <Search className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-2">
            <label className="text-sm font-medium text-[var(--ui-input-text)] transition-colors">
                  Role for new shares
                </label>
                <Select value={shareRole} onValueChange={setShareRole}>
              <SelectTrigger className="bg-[var(--ui-input-bg)] border-[var(--ui-input-border)] text-[var(--ui-input-text)] transition-colors">
                    <SelectValue />
                  </SelectTrigger>
              <SelectContent className="bg-[var(--ui-popover-bg)] border-[var(--ui-input-border)] transition-colors">
                    <SelectItem value="viewer">Viewer</SelectItem>
                    <SelectItem value="editor">Editor</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {users.map((u) => (
                  <div
                    key={u.id}
                className="flex items-center justify-between p-2 border border-[var(--ui-input-border)] rounded-md transition-colors"
                  >
                <div className="min-w-0 flex-1 transition-colors">
                  <p className="font-medium text-sm truncate text-[var(--ui-input-text)]">
                        {u.name || u.username}
                      </p>
                  <p className="text-xs text-[var(--ui-btn-ghost-text)] truncate transition-colors">
                        {u.email}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleShare(u.email)}
                      disabled={sharing}
                      className="ml-2 shrink-0"
                    >
                      {sharing ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <UserPlus className="h-4 w-4 mr-2" />
                      )}
                      Share
                    </Button>
                  </div>
                ))}
                {users.length === 0 && searchQuery && !isSearching && (
              <p className="text-center text-sm text-[var(--ui-btn-ghost-text)] py-4 transition-colors">
                    No users found.
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => setShareOpen(false)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ProjectSelector;
