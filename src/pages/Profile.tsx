import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Lock,
  User as UserIcon,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Github,
  MessageSquare,
  Zap,
  FolderOpen,
  Clock,
  CreditCard,
  Key,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useApiConfig } from "@/lib/api-config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import SiteFooter from "@/components/SiteFooter";
import RepoList from "@/components/RepoList";

const Profile = () => {
  const { user } = useAuth();
  const { apiBase } = useApiConfig();
  const navigate = useNavigate();

  const [email, setEmail] = useState(user?.email || "");
  const [username, setUsername] = useState(user?.name || "");
  
  const [apiKeys, setApiKeys] = useState<string[]>([]);
  const [newApiKey, setNewApiKey] = useState("");
  const [useOwnKey, setUseOwnKey] = useState<boolean>(true);
  const [loadingKeys, setLoadingKeys] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [githubConnected, setGithubConnected] = useState(false);
  const [githubProfile, setGithubProfile] = useState<any>(null);

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [usageStats, setUsageStats] = useState<any>(null);
  const [recentChats, setRecentChats] = useState<any[]>([]);
  const [loadingUsage, setLoadingUsage] = useState(true);
  const [activeTab, setActiveTab] = useState<"personal" | "integrations" | "subscriptions">("personal");

  const fetchUserData = async () => {
    try {
      const res = await fetch(`${apiBase}/users/me`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          if (data.user.email && data.user.email !== "unknown@example.com") setEmail(data.user.email);
          if (data.user.name && data.user.name !== "Unknown") setUsername(data.user.name);
          if (data.user.api_keys) setApiKeys(data.user.api_keys);
          if (data.user.use_own_key !== undefined) setUseOwnKey(data.user.use_own_key);
        }
      }
    } catch (e) {
      console.error("Failed to fetch user data", e);
    }
  };

  const fetchGithubProfile = async () => {
    try {
      const res = await fetch(`${apiBase}/git/github/user`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setGithubProfile(data);
        setGithubConnected(true);
      }
    } catch (e) {
      console.error("Failed to fetch GitHub profile", e);
    }
  };

  const fetchUsageStats = async () => {
    setLoadingUsage(true);
    try {
      // Removed non-existent /web/usage/stats and /web/chats endpoints for now
    } catch (e) {
      console.error("Failed to fetch usage stats", e);
    } finally {
      setLoadingUsage(false);
    }
  };

  useEffect(() => {
    if (user) {
      if (user.email) setEmail(user.email);
      if (user.name) setUsername(user.name);
    }
    fetchUserData();
    fetchGithubProfile();
    fetchUsageStats();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) {
    return null;
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingProfile(true);
    setMessage(null);

    try {
      const res = await fetch(`${apiBase}/auth/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: username, api_keys: apiKeys, use_own_key: useOwnKey }),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to update profile");

      setMessage({
        type: "success",
        text: "Profile updated successfully! Refreshing...",
      });
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleAddKey = async () => {
    if (!newApiKey.trim()) return;
    const updatedKeys = [...apiKeys, newApiKey.trim()];
    setLoadingKeys(true);
    try {
      const res = await fetch(`${apiBase}/auth/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: username, api_keys: updatedKeys, use_own_key: useOwnKey }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to save API key");
      setApiKeys(updatedKeys);
      setNewApiKey("");
      setMessage({ type: "success", text: "API Key added successfully!" });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoadingKeys(false);
    }
  };

  const handleRemoveKey = async (index: number) => {
    const updatedKeys = apiKeys.filter((_, i) => i !== index);
    setLoadingKeys(true);
    try {
      const res = await fetch(`${apiBase}/auth/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: username, api_keys: updatedKeys, use_own_key: useOwnKey }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to remove API key");
      setApiKeys(updatedKeys);
      setMessage({ type: "success", text: "API Key removed successfully!" });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoadingKeys(false);
    }
  };

  const handleToggleOwnKey = async (val: boolean) => {
    setUseOwnKey(val);
    try {
      const res = await fetch(`${apiBase}/auth/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: username, api_keys: apiKeys, use_own_key: val }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update preference");
      setMessage({ type: "success", text: `Now using ${val ? "your personal keys" : "CoBuild AI"}.` });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "New passwords do not match" });
      return;
    }

    setLoadingPassword(true);
    setMessage(null);

    try {
      const res = await fetch(`${apiBase}/auth/password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to update password");

      setMessage({ type: "success", text: "Password changed successfully" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoadingPassword(false);
    }
  };

  const handleConnectGitHub = async () => {
    try {
      const res = await fetch(`${apiBase}/git/auth/github/url`, {
        credentials: "include",
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setMessage({ type: "error", text: "Failed to get GitHub auth URL" });
      }
    } catch (e) {
      setMessage({ type: "error", text: "Network error connecting to GitHub" });
    }
  };

  const handleDisconnectGitHub = async () => {
    try {
      await fetch(`${apiBase}/git/github/disconnect`, {
        method: "POST",
        credentials: "include",
      });
    } catch (e) {
      console.error("Failed to disconnect", e);
    }
    setGithubConnected(false);
    setGithubProfile(null);
    setMessage({ type: "success", text: "Disconnected from GitHub" });
  };

  return (
    <div className="min-h-screen bg-background gradient-mesh flex flex-col">
      <div className="max-w-6xl mx-auto w-full px-6 py-12 flex-1 flex flex-col">
        <div className="mb-8 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => window.history.length > 1 ? navigate(-1) : navigate("/web")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">
            Profile Settings
          </h1>
        </div>

        <div className="flex flex-col md:flex-row gap-8 flex-1">
          {/* Sidebar */}
          <aside className="w-full md:w-64 shrink-0">
            <nav className="flex md:flex-col gap-2 overflow-x-auto pb-2 md:pb-0">
              <Button
                variant={activeTab === "personal" ? "secondary" : "ghost"}
                className="w-full justify-start whitespace-nowrap"
                onClick={() => setActiveTab("personal")}
              >
                <UserIcon className="w-4 h-4 mr-2" />
                Personal
              </Button>
              <Button
                variant={activeTab === "integrations" ? "secondary" : "ghost"}
                className="w-full justify-start whitespace-nowrap"
                onClick={() => setActiveTab("integrations")}
              >
                <Github className="w-4 h-4 mr-2" />
                Integrations
              </Button>
              <Button
                variant={activeTab === "subscriptions" ? "secondary" : "ghost"}
                className="w-full justify-start whitespace-nowrap"
                onClick={() => setActiveTab("subscriptions")}
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Subscriptions
              </Button>
            </nav>
          </aside>

          {/* Content Area */}
          <main className="flex-1 min-w-0 space-y-8">
            {activeTab === "personal" && (
              <>
                {/* Usage Overview */}
                <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
                  {loadingUsage ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-24 rounded-xl" />
                    ))
                  ) : (
                    <>
                      <StatCard
                        icon={Zap}
                        label="Prompts Left"
                        value={user?.available_prompts !== undefined ? (user.available_prompts > 900000 ? "∞" : user.available_prompts) : "—"}
                      />
                      <StatCard
                        icon={MessageSquare}
                        label="Total Prompts"
                        value={usageStats?.total_prompts ?? recentChats.reduce((sum: number, c: any) => sum + (c.message_count || 0), 0)}
                      />
                      <StatCard
                        icon={FolderOpen}
                        label="Projects"
                        value={usageStats?.total_projects ?? "—"}
                      />
                      <StatCard
                        icon={Clock}
                        label="Chats"
                        value={recentChats.length}
                      />
                    </>
                  )}
                </div>

                {/* Recent Chat History */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <h2 className="text-lg font-semibold">Recent Prompts</h2>
                  </div>
                  {loadingUsage ? (
                    <div className="space-y-3">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-12 rounded-lg" />
                      ))}
                    </div>
                  ) : recentChats.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No chats yet. Start building something!</p>
                  ) : (
                    <div className="space-y-2">
                      {recentChats.map((chat: any) => (
                        <button
                          key={chat.id}
                          onClick={() => navigate(`/web/chat/${chat.id}`)}
                          className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-secondary/60 transition-colors text-left group"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate text-foreground group-hover:text-primary transition-colors">
                              {chat.title || chat.id?.slice(0, 8)}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {chat.message_count ?? 0} messages
                              {chat.created_at && ` · ${new Date(chat.created_at).toLocaleDateString()}`}
                            </p>
                          </div>
                          <ArrowLeft className="w-3.5 h-3.5 text-muted-foreground rotate-180 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid gap-8 md:grid-cols-2">
                  {/* Profile Info */}
                  <div className="space-y-6">
                    <div className="rounded-xl border border-border bg-card p-6">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary">
                          <UserIcon className="w-5 h-5" />
                        </div>
                        <h2 className="text-lg font-semibold">Personal Information</h2>
                      </div>

                      <form onSubmit={handleUpdateProfile} className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-muted-foreground">
                            Username
                          </label>
                          <Input
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Your display name"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-muted-foreground">
                            Email Address
                          </label>
                          <Input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="your@email.com"
                            required
                          />
                        </div>
                        <Button
                          type="submit"
                          className="w-full"
                          disabled={loadingProfile}
                        >
                          {loadingProfile ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4 mr-2" />
                          )}
                          Save Changes
                        </Button>
                      </form>
                    </div>
                  </div>

                  {/* Security */}
                  <div className="space-y-6">
                    <div className="rounded-xl border border-border bg-card p-6">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary">
                          <Lock className="w-5 h-5" />
                        </div>
                        <h2 className="text-lg font-semibold">Security</h2>
                      </div>

                      <form onSubmit={handleChangePassword} className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-muted-foreground">
                            Current Password
                          </label>
                          <Input
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-muted-foreground">
                            New Password
                          </label>
                          <Input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                            minLength={6}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-muted-foreground">
                            Confirm New Password
                          </label>
                          <Input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                            minLength={6}
                          />
                        </div>
                        <Button
                          type="submit"
                          variant="outline"
                          className="w-full"
                          disabled={loadingPassword}
                        >
                          {loadingPassword ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            "Change Password"
                          )}
                        </Button>
                      </form>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === "integrations" && (
              <div className="space-y-6">
                <div className="rounded-xl border border-border bg-card p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                      <Key className="w-5 h-5" />
                    </div>
                    <h2 className="text-lg font-semibold">AI Provider API Keys</h2>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium">Gemini API Keys (BYOK)</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Add your own Gemini API keys for unlimited prompting on supported plans. 
                        If you add multiple, they can be rotated automatically.
                      </p>
                    </div>

                    {apiKeys.length > 0 && (
                      <div className="space-y-4 mb-4">
                        <div className="flex items-center gap-2 p-3 rounded-lg border border-border bg-secondary/10">
                          <div className="flex-1">
                            <h4 className="text-sm font-medium">Use Personal Keys</h4>
                            <p className="text-xs text-muted-foreground">When enabled, your own API keys will be used, bypassing standard prompt limits.</p>
                          </div>
                          <Button 
                            variant={useOwnKey ? "default" : "outline"} 
                            onClick={() => handleToggleOwnKey(true)}
                            size="sm"
                          >
                            Enabled
                          </Button>
                          <Button 
                            variant={!useOwnKey ? "default" : "outline"} 
                            onClick={() => handleToggleOwnKey(false)}
                            size="sm"
                          >
                            Disabled
                          </Button>
                        </div>
                        <div className="space-y-2">
                        {apiKeys.map((key, i) => (
                          <div key={i} className="flex items-center justify-between p-3 rounded-lg border border-border bg-secondary/20">
                            <span className="font-mono text-sm">
                              {key.length > 12 ? `${key.slice(0, 6)}••••••••${key.slice(-4)}` : "••••••••••••"}
                            </span>
                            <Button variant="ghost" size="sm" onClick={() => handleRemoveKey(i)} disabled={loadingKeys}>
                              Remove
                            </Button>
                          </div>
                        ))}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Input type="password" placeholder="Paste API Key here (e.g. AIzaSy...)" value={newApiKey} onChange={(e) => setNewApiKey(e.target.value)} disabled={loadingKeys} />
                      <Button onClick={handleAddKey} disabled={!newApiKey.trim() || loadingKeys}>{loadingKeys ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add Key"}</Button>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-card p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                      <Github className="w-5 h-5" />
                    </div>
                    <h2 className="text-lg font-semibold">Integrations</h2>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-medium">GitHub</h3>
                        <p className="text-sm text-muted-foreground">
                          Connect your GitHub account to access repositories.
                        </p>
                      </div>
                      <Button
                        variant={githubConnected ? "outline" : "default"}
                        onClick={
                          githubConnected
                            ? handleDisconnectGitHub
                            : handleConnectGitHub
                        }
                      >
                        {githubConnected ? "Disconnect" : "Connect to GitHub"}
                      </Button>
                    </div>

                    {githubConnected && githubProfile && (
                      <div className="flex items-center gap-4 p-4 rounded-lg border border-border bg-secondary/20">
                        <img
                          src={githubProfile.avatar_url}
                          alt={githubProfile.login}
                          className="w-12 h-12 rounded-full border border-border"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">
                              {githubProfile.name || githubProfile.login}
                            </span>
                            <a
                              href={githubProfile.html_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-muted-foreground hover:text-primary hover:underline"
                            >
                              @{githubProfile.login}
                            </a>
                          </div>
                          {githubProfile.bio && (
                            <p className="text-xs text-muted-foreground truncate max-w-md">
                              {githubProfile.bio}
                            </p>
                          )}
                          <div className="flex items-center gap-3 mt-1.5 text-[10px] text-muted-foreground">
                            <span>{githubProfile.public_repos} Repositories</span>
                            <span>{githubProfile.followers} Followers</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {githubConnected && <RepoList />}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "subscriptions" && (
              <div className="space-y-6">
                <div className="rounded-xl border border-border bg-card p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <h2 className="text-lg font-semibold">Subscriptions</h2>
                  </div>
                  <div className="text-center py-8">
                    <CreditCard className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
                    <h3 className="text-lg font-medium text-foreground">No Active Subscription</h3>
                    <p className="text-sm text-muted-foreground mt-2 max-w-sm mx-auto">
                      You are currently on the free plan. Upgrade to unlock premium features and higher usage limits.
                    </p>
                    <Button className="mt-6" variant="default" onClick={() => navigate("/upgrade")}>
                      Upgrade Plan
                    </Button>
                  </div>
                </div>
              </div>
            )}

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
          </main>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
};

const StatCard = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
}) => (
  <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-2">
    <div className="flex items-center gap-2 text-muted-foreground">
      <Icon className="w-4 h-4" />
      <span className="text-[11px] font-medium uppercase tracking-wider">{label}</span>
    </div>
    <span className="text-2xl font-bold text-foreground">{value}</span>
  </div>
);

export default Profile;
