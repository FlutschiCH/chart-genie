import { useState } from "react";
import { useApiConfig } from "@/lib/api-config";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Loader2, RefreshCw } from "lucide-react";

const AdminSetupPanel = () => {
  const { apiBase } = useApiConfig();
  const [syncing, setSyncing] = useState(false);
  const [restartingBridge, setRestartingBridge] = useState(false);

  const handleSyncVolume = async () => {
    setSyncing(true);
    try {
      const res = await fetch(`${apiBase}/setup/sync-volume`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clean_master_engine: true }),
        credentials: "include",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to sync volume");

      toast({
        title: "Sync Successful",
        description: data.message || "Volume synchronized successfully.",
      });
    } catch (e: any) {
      toast({
        title: "Sync Failed",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleRestartBridge = async () => {
    setRestartingBridge(true);
    try {
      const res = await fetch(`${apiBase}/vitebridge/restart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to restart Vite bridge");

      toast({
        title: "Restart Successful",
        description: data.message || "Vite bridge restarted successfully.",
      });
    } catch (e: any) {
      toast({
        title: "Restart Failed",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setRestartingBridge(false);
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-muted/30 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">System Setup</h2>
          <p className="text-muted-foreground mt-1">
            Manage system configurations and data synchronization.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="space-y-1">
              <h3 className="font-semibold text-foreground">
                Sync Template Repository
              </h3>
              <p className="text-sm text-muted-foreground">
                Syncs the master template engine to the persistent volume and
                runs npm install.
              </p>
            </div>

            <Button onClick={handleSyncVolume} disabled={syncing}>
              {syncing ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              Sync to Volume
            </Button>
          </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 mt-6">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              <div className="space-y-1">
                <h3 className="font-semibold text-foreground">Restart Vite Bridge</h3>
                <p className="text-sm text-muted-foreground">
                  Restarts the background Node process serving the Vite dev environment. Useful if the preview crashes.
                </p>
              </div>
              <Button onClick={handleRestartBridge} disabled={restartingBridge} variant="secondary">
                {restartingBridge ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                Restart Bridge
              </Button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSetupPanel;
