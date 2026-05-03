import { useState, useEffect } from "react";
import {
  Loader2,
  Settings2,
  Monitor,
  MessageSquare,
  Plus,
  Trash2,
  Search,
  HardDrive,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useApiConfig } from "@/lib/api-config";

const DEFAULT_MODULES = [
  "preview",
  "setup",
  "projects",
  "projects_routes",
  "git_routes",
  "git",
  "deploy",
  "deploy_routes",
  "sqlHandler",
  "agent",
  "app",
  "handler",
  "geminiHandler",
  "vitebridge",
  "virtual_fs_cache",
  "frontend",
  "models",
  "_client",
  "ftp",
  "ngrok",
];

interface ModuleConfig {
  info_console?: boolean;
  error_console?: boolean;
  info_discord?: boolean;
  error_discord?: boolean;
  console?: boolean; // legacy
  discord?: boolean; // legacy
}

interface LoggingConfig {
  global_info_console: boolean;
  global_error_console: boolean;
  global_info_discord: boolean;
  global_error_discord: boolean;
  global_console?: boolean; // legacy
  global_discord?: boolean; // legacy
  modules: Record<string, ModuleConfig>;
}

const AdminSettingsPanel = () => {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<LoggingConfig>({
    global_info_console: true,
    global_error_console: true,
    global_info_discord: false,
    global_error_discord: false,
    modules: {},
  });
  const [useLocalGitMode, setUseLocalGitMode] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [newModule, setNewModule] = useState("");
  const { toast } = useToast();
  const { apiBase } = useApiConfig();

  useEffect(() => {
    fetchSettings();
  }, [apiBase]);

  const fetchSettings = async () => {
    try {
      const [logRes, gitRes] = await Promise.all([
        fetch(`${apiBase}/settings/logging`, { credentials: "include" }),
        fetch(`${apiBase}/git/settings/local_git_mode`, {
          credentials: "include",
        }),
      ]);

      if (logRes.ok) {
        const data = await logRes.json();
        setConfig({
          global_info_console:
            data.global_info_console ?? data.global_console ?? true,
          global_error_console:
            data.global_error_console ?? data.global_console ?? true,
          global_info_discord:
            data.global_info_discord ?? data.global_discord ?? false,
          global_error_discord:
            data.global_error_discord ?? data.global_discord ?? false,
          modules: data.modules || {},
        });
      }

      if (gitRes.ok) {
        const gitData = await gitRes.json();
        setUseLocalGitMode(gitData.use_local_git_mode);
      }
    } catch (error) {
      console.error("Failed to fetch settings", error);
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (newConfig: LoggingConfig) => {
    try {
      const res = await fetch(`${apiBase}/settings/logging`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(newConfig),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: "Success", description: "Logging preferences saved." });
      } else {
        toast({
          title: "Error",
          description: data.error,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const toggleLocalGitMode = async (checked: boolean) => {
    setUseLocalGitMode(checked);
    try {
      const res = await fetch(`${apiBase}/git/settings/local_git_mode`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ use_local_git_mode: checked }),
      });
      if (res.ok) {
        toast({ title: "Success", description: "Local Git Mode updated." });
      } else {
        const data = await res.json();
        toast({
          title: "Error",
          description: data.error || "Failed to update.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const updateGlobal = (key: keyof LoggingConfig, value: boolean) => {
    const updated = { ...config, [key]: value };
    setConfig(updated);
    saveConfig(updated);
  };

  const updateModule = (
    mod: string,
    key: keyof ModuleConfig,
    value: boolean,
  ) => {
    const updated = { ...config };
    if (!updated.modules[mod]) {
      updated.modules[mod] = {
        info_console: updated.global_info_console,
        error_console: updated.global_error_console,
        info_discord: updated.global_info_discord,
        error_discord: updated.global_error_discord,
      };
    }
    updated.modules[mod][key] = value;
    setConfig(updated);
    saveConfig(updated);
  };

  const removeModule = (mod: string) => {
    const updated = { ...config };
    delete updated.modules[mod];
    setConfig(updated);
    saveConfig(updated);
  };

  const handleAddModule = () => {
    if (!newModule.trim()) return;
    const modName = newModule.trim().replace(/\.py$/, ""); // normalize
    if (config.modules[modName]) {
      toast({
        title: "Info",
        description: "Module already exists in custom rules.",
      });
      return;
    }
    const updated = { ...config };
    updated.modules[modName] = {
      info_console: config.global_info_console,
      error_console: config.global_error_console,
      info_discord: config.global_info_discord,
      error_discord: config.global_error_discord,
    };
    setConfig(updated);
    saveConfig(updated);
    setNewModule("");
  };

  const allModules = Array.from(
    new Set([...DEFAULT_MODULES, ...Object.keys(config.modules)]),
  ).sort();

  const filteredModules = allModules.filter((mod) =>
    mod.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const toggleAllModules = (type: "console" | "discord", value: boolean) => {
    const updated = { ...config };
    updated.modules = { ...updated.modules };

    allModules.forEach((mod) => {
      const existing = updated.modules[mod] || {};
      updated.modules[mod] = {
        ...existing,
        [`info_${type}`]: value,
        [`error_${type}`]: value,
      };
      // Nullify legacy fields during a bulk toggle to respect the new structure
      delete updated.modules[mod].console;
      delete updated.modules[mod].discord;
    });
    setConfig(updated);
    saveConfig(updated);
  };

  return (
    <div className="flex-1 overflow-auto bg-muted/30 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">App Settings</h2>
          <p className="text-muted-foreground mt-1">
            Configure global application settings and toggles.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center p-8">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Global Settings */}
            <div className="bg-card border border-border rounded-lg p-6 space-y-4">
              <h3 className="text-lg font-medium flex items-center gap-2 border-b border-border/50 pb-2">
                <Settings2 className="w-5 h-5 text-primary" /> Global Logging
                Targets
              </h3>

              <div className="flex items-center justify-between py-2">
                <div className="space-y-0.5">
                  <p className="font-medium flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-muted-foreground" />{" "}
                    Console / Terminal
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Forward logs to the standard output and the live UI logs
                    panel.
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm cursor-pointer hover:text-primary transition-colors">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-primary focus:ring-primary w-4 h-4"
                      checked={config.global_info_console}
                      onChange={(e) =>
                        updateGlobal("global_info_console", e.target.checked)
                      }
                    />
                    Info
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer hover:text-primary transition-colors">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-primary focus:ring-primary w-4 h-4"
                      checked={config.global_error_console}
                      onChange={(e) =>
                        updateGlobal("global_error_console", e.target.checked)
                      }
                    />
                    Errors
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between py-3 border-t border-border/30">
                <div className="space-y-0.5">
                  <p className="font-medium flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#5865F2]" /> Discord
                    Webhook
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Forward system logs to your configured Discord channel.
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm cursor-pointer hover:text-primary transition-colors">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-primary focus:ring-primary w-4 h-4"
                      checked={config.global_info_discord}
                      onChange={(e) =>
                        updateGlobal("global_info_discord", e.target.checked)
                      }
                    />
                    Info
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer hover:text-primary transition-colors">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-primary focus:ring-primary w-4 h-4"
                      checked={config.global_error_discord}
                      onChange={(e) =>
                        updateGlobal("global_error_discord", e.target.checked)
                      }
                    />
                    Errors
                  </label>
                </div>
              </div>
            </div>

            {/* Git Settings */}
            <div className="bg-card border border-border rounded-lg p-6 space-y-4">
              <h3 className="text-lg font-medium flex items-center gap-2 border-b border-border/50 pb-2">
                <HardDrive className="w-5 h-5 text-primary" /> Workspace
                Settings
              </h3>

              <div className="flex items-center justify-between py-2">
                <div className="space-y-0.5">
                  <p className="font-medium flex items-center gap-2">
                    Use Local Git Mode
                  </p>
                  <p className="text-sm text-muted-foreground">
                    When enabled, bypasses database-based file storage and uses
                    local file system directly via Git.
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm cursor-pointer hover:text-primary transition-colors">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-primary focus:ring-primary w-4 h-4"
                      checked={useLocalGitMode}
                      onChange={(e) => toggleLocalGitMode(e.target.checked)}
                    />
                    Enabled
                  </label>
                </div>
              </div>
            </div>

            {/* Module Specific Overrides */}
            <div className="bg-card border border-border rounded-lg p-6 space-y-4">
              <h3 className="text-lg font-medium flex items-center gap-2 border-b border-border/50 pb-2">
                Selective Module Overrides
              </h3>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <p className="text-sm text-muted-foreground">
                  Toggle logging individually for backend python modules. These
                  values override the global settings.
                </p>
                <div className="flex items-center gap-3 text-xs font-medium">
                  <div className="flex items-center gap-1 bg-muted/50 rounded-md p-1 border border-border/50">
                    <span className="px-2 text-muted-foreground">Console:</span>
                    <button
                      onClick={() => toggleAllModules("console", true)}
                      className="px-2 py-1 rounded hover:bg-background hover:shadow-sm transition-all text-muted-foreground hover:text-foreground"
                    >
                      All
                    </button>
                    <button
                      onClick={() => toggleAllModules("console", false)}
                      className="px-2 py-1 rounded hover:bg-background hover:shadow-sm transition-all text-muted-foreground hover:text-foreground"
                    >
                      None
                    </button>
                  </div>
                  <div className="flex items-center gap-1 bg-muted/50 rounded-md p-1 border border-border/50">
                    <span className="px-2 text-muted-foreground">Discord:</span>
                    <button
                      onClick={() => toggleAllModules("discord", true)}
                      className="px-2 py-1 rounded hover:bg-background hover:shadow-sm transition-all text-muted-foreground hover:text-foreground"
                    >
                      All
                    </button>
                    <button
                      onClick={() => toggleAllModules("discord", false)}
                      className="px-2 py-1 rounded hover:bg-background hover:shadow-sm transition-all text-muted-foreground hover:text-foreground"
                    >
                      None
                    </button>
                  </div>
                </div>
              </div>

              <div className="relative mb-4">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search modules..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-2">
                {filteredModules.map((mod) => {
                  const isCustom = !DEFAULT_MODULES.includes(mod);
                  const isDefaultOff = [
                    "models",
                    "_client",
                    "ftp",
                    "ngrok",
                  ].includes(mod);
                  const modConfig = config.modules[mod] || {};
                  const infoConsole =
                    modConfig.info_console ??
                    modConfig.console ??
                    (isDefaultOff ? false : config.global_info_console);
                  const errorConsole =
                    modConfig.error_console ??
                    modConfig.console ??
                    (isDefaultOff ? false : config.global_error_console);
                  const infoDiscord =
                    modConfig.info_discord ??
                    modConfig.discord ??
                    (isDefaultOff ? false : config.global_info_discord);
                  const errorDiscord =
                    modConfig.error_discord ??
                    modConfig.discord ??
                    (isDefaultOff ? false : config.global_error_discord);

                  return (
                    <div
                      key={mod}
                      className="flex flex-col sm:flex-row sm:items-center justify-between bg-muted/20 p-3 rounded-md border border-border/50"
                    >
                      <div className="flex items-center gap-2 mb-3 sm:mb-0">
                        <span className="font-mono text-sm font-semibold">
                          {mod}.py
                        </span>
                        {isCustom && (
                          <button
                            onClick={() => removeModule(mod)}
                            className="text-destructive/80 hover:text-destructive p-1 rounded-sm hover:bg-destructive/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-6 sm:gap-8">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                            <Monitor className="w-3 h-3" /> Console
                          </div>
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1.5 text-sm cursor-pointer hover:text-primary transition-colors">
                              <input
                                type="checkbox"
                                className="rounded border-gray-300 text-primary focus:ring-primary w-3.5 h-3.5"
                                checked={infoConsole}
                                onChange={(e) =>
                                  updateModule(
                                    mod,
                                    "info_console",
                                    e.target.checked,
                                  )
                                }
                              />
                              Info
                            </label>
                            <label className="flex items-center gap-1.5 text-sm cursor-pointer hover:text-primary transition-colors">
                              <input
                                type="checkbox"
                                className="rounded border-gray-300 text-primary focus:ring-primary w-3.5 h-3.5"
                                checked={errorConsole}
                                onChange={(e) =>
                                  updateModule(
                                    mod,
                                    "error_console",
                                    e.target.checked,
                                  )
                                }
                              />
                              Error
                            </label>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                            <MessageSquare className="w-3 h-3 text-[#5865F2]" />{" "}
                            Discord
                          </div>
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1.5 text-sm cursor-pointer hover:text-primary transition-colors">
                              <input
                                type="checkbox"
                                className="rounded border-gray-300 text-primary focus:ring-primary w-3.5 h-3.5"
                                checked={infoDiscord}
                                onChange={(e) =>
                                  updateModule(
                                    mod,
                                    "info_discord",
                                    e.target.checked,
                                  )
                                }
                              />
                              Info
                            </label>
                            <label className="flex items-center gap-1.5 text-sm cursor-pointer hover:text-primary transition-colors">
                              <input
                                type="checkbox"
                                className="rounded border-gray-300 text-primary focus:ring-primary w-3.5 h-3.5"
                                checked={errorDiscord}
                                onChange={(e) =>
                                  updateModule(
                                    mod,
                                    "error_discord",
                                    e.target.checked,
                                  )
                                }
                              />
                              Error
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border/50">
                <input
                  type="text"
                  value={newModule}
                  onChange={(e) => setNewModule(e.target.value)}
                  placeholder="Add custom module (e.g. ftp_routes)"
                  className="flex-1 bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  onKeyDown={(e) => e.key === "Enter" && handleAddModule()}
                />
                <button
                  onClick={handleAddModule}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default AdminSettingsPanel;
