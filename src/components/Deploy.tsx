import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Server, Upload, Trash2, Copy, Triangle, ExternalLink, CheckCircle2 } from "lucide-react";
import { useApiConfig } from "@/lib/api-config";
import { toast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FtpSetting {
  id: string;
  name: string;
  host: string;
  user: string;
  password?: string;
  dir: string;
}

interface DeployModalProps {
  projectId: string;
  onClose: () => void;
}

export const DeployModal: React.FC<DeployModalProps> = ({
  projectId,
  onClose,
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { apiBase } = useApiConfig();
  const [savedSettings, setSavedSettings] = useState<FtpSetting[]>([]);
  const [selectedSetting, setSelectedSetting] = useState<string>("new");
  const [ftpHost, setFtpHost] = useState("");
  const [ftpUser, setFtpUser] = useState("");
  const [ftpPassword, setFtpPassword] = useState("");
  const [ftpDir, setFtpDir] = useState("/");
  const [settingName, setSettingName] = useState("");
  const [loading, setLoading] = useState(false);
  const [deployMethod, setDeployMethod] = useState<"vercel" | "ftp">("vercel");
  const [isVercelConnected, setIsVercelConnected] = useState<boolean | null>(null);

  const isSaved = selectedSetting !== "new";

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch(`${apiBase}/admin/me/ftp`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setSavedSettings(data.settings || []);
        }
      } catch (err) {
        console.error("Failed to fetch FTP settings", err);
      }
    };
    fetchSettings();
  }, [apiBase]);

  useEffect(() => {
    if (deployMethod !== "vercel") return;
    const checkVercelStatus = async () => {
      setIsVercelConnected(null);
      try {
        const res = await fetch(`${apiBase}/vercel/auth/status`, { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setIsVercelConnected(data.connected);
        } else {
          setIsVercelConnected(false);
        }
      } catch (e) {
        setIsVercelConnected(false);
      }
    };
    checkVercelStatus();
  }, [apiBase, deployMethod]);

  const handleSelect = (val: string) => {
    setSelectedSetting(val);
    if (val === "new") {
      setFtpHost("");
      setFtpUser("");
      setFtpPassword("");
      setFtpDir("/");
      setSettingName("");
    } else {
      const found = savedSettings.find((s) => s.id === val);
      if (found) {
        setFtpHost(found.host);
        setFtpUser(found.user);
        setFtpPassword(found.password || "");
        setFtpDir(found.dir || "/");
        setSettingName(found.name || "");
      }
    }
  };

  const handleDeleteSetting = async (id: string) => {
    try {
      const res = await fetch(`${apiBase}/admin/me/ftp/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setSavedSettings((prev) => prev.filter((s) => s.id !== id));
        if (selectedSetting === id) handleSelect("new");
        toast({ title: "Deleted", description: "FTP setting removed." });
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to delete setting.",
        variant: "destructive",
      });
    }
  };

  const handleDuplicate = () => {
    const found = savedSettings.find((s) => s.id === selectedSetting);
    if (found) {
      setSettingName(`${found.name} (Copy)`);
      setSelectedSetting("new");
    }
  };

  const handleDeploy = async () => {
    setLoading(true);

    try {
      const response = await fetch(`${apiBase}/deploy/${projectId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          setting_id: selectedSetting === "new" ? undefined : selectedSetting,
          ftp_host: ftpHost,
          ftp_user: ftpUser,
          ftp_password: ftpPassword,
          ftp_dir: ftpDir,
          setting_name: settingName,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to deploy");
      }

      toast({
        title: "Deployment Successful",
        description: data.message || "Project has been successfully deployed.",
      });
      onClose();
    } catch (err: any) {
      toast({
        title: "Deployment Failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVercelConnect = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/vercel/auth/url`, { credentials: "include" });
      const data = await res.json();
      
      if (res.ok && data.url) {
        window.location.href = data.url;
      } else {
        throw new Error(data.error || "Failed to initiate Vercel connection");
      }
    } catch (e: any) {
      toast({
        title: "Connection Failed",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVercelDeploy = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/vercel/deploy/${projectId}`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error && data.error.includes("Vercel token not found")) {
          setIsVercelConnected(false);
          throw new Error("Please connect your Vercel account first.");
        }
        throw new Error(data.error || "Failed to deploy to Vercel");
      }
      toast({
        title: "Deployment Triggered",
        description: (
          <div className="flex flex-col gap-1 mt-1">
            <span>Project deployed to Vercel successfully.</span>
            {data.deploy_url && (
              <a href={data.deploy_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                View Deployment <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        ),
      });
      onClose();
    } catch (e: any) {
      toast({
        title: "Deployment Failed",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={(open) => !open && !loading && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Server className="w-5 h-5 text-primary" />
            Deploy Project
          </DialogTitle>
          <DialogDescription>
            Choose your preferred deployment method to publish your project.
          </DialogDescription>
        </DialogHeader>

        <div className="flex border-b border-border bg-muted/50 rounded-t-lg mt-2">
          <button
            onClick={() => setDeployMethod("vercel")}
            className={`flex-1 py-2 text-sm font-medium border-b-2 transition-colors ${
              deployMethod === "vercel"
                ? "border-primary text-primary bg-background"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Vercel
          </button>
          {isAdmin && (
            <button
              onClick={() => setDeployMethod("ftp")}
              className={`flex-1 py-2 text-sm font-medium border-b-2 transition-colors ${
                deployMethod === "ftp"
                  ? "border-primary text-primary bg-background"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              FTP
            </button>
          )}
        </div>

        {deployMethod === "vercel" ? (
          <div className="grid gap-4 py-4">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Deploy your project instantly to Vercel. Ensure your project is linked to a GitHub repository first.
              </p>
              {isVercelConnected === null ? (
                <div className="flex items-center justify-center p-4">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : !isVercelConnected ? (
                <div className="space-y-2 p-4 bg-muted/30 border rounded-lg">
                  <label className="text-sm font-medium">Vercel Account Not Connected</label>
                  <p className="text-xs text-muted-foreground">
                    Please authorize CoBuild to deploy to your Vercel account.
                  </p>
                  <Button onClick={handleVercelConnect} disabled={loading} className="w-full mt-2 glow-cyan">
                    Connect Vercel Account
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-medium">Vercel Connected</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleVercelConnect}
                    className="text-xs"
                  >
                    Reconnect
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : deployMethod === "ftp" && isAdmin ? (
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Connection</label>
              <div className="flex gap-2">
                <Select
                  value={selectedSetting}
                  onValueChange={handleSelect}
                  disabled={loading}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select connection" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New Connection</SelectItem>
                    {savedSettings.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} ({s.host})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isSaved && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleDuplicate}
                      disabled={loading}
                      title="Duplicate Connection"
                    >
                      <Copy className="w-4 h-4 text-muted-foreground" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDeleteSetting(selectedSetting)}
                      disabled={loading}
                      title="Delete Connection"
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Connection Name</label>
              <Input
                value={settingName}
                onChange={(e) => setSettingName(e.target.value)}
                placeholder="e.g. Production Server"
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">FTP Host</label>
              <Input
                value={ftpHost}
                onChange={(e) => setFtpHost(e.target.value)}
                placeholder="ftp.example.com"
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">FTP User</label>
              <Input
                value={ftpUser}
                onChange={(e) => setFtpUser(e.target.value)}
                placeholder="username"
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">FTP Password</label>
              <Input
                type="password"
                value={ftpPassword}
                onChange={(e) => setFtpPassword(e.target.value)}
                placeholder="••••••••"
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Target Directory</label>
              <Input
                value={ftpDir}
                onChange={(e) => setFtpDir(e.target.value)}
                placeholder="/"
                disabled={loading}
              />
            </div>
          </div>
        ) : null}

        <div className="flex justify-end gap-2 pt-2 border-t mt-2">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          {deployMethod === "vercel" ? (
            <Button
              onClick={handleVercelDeploy}
              disabled={loading}
              className="gap-2 bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Triangle className="w-4 h-4 fill-current" />
              )}
              {loading ? "Deploying..." : "Deploy to Vercel"}
            </Button>
          ) : (
            <Button
              onClick={handleDeploy}
              disabled={
                loading || !ftpHost || !ftpUser || !ftpPassword || !settingName
              }
              className="gap-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              {loading ? "Deploying..." : "Deploy via FTP"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
