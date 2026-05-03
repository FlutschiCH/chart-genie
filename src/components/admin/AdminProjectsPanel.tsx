import { useState, useEffect } from "react";
import { useApiConfig } from "@/lib/api-config";
import {
  Folder,
  FolderOpen,
  File,
  Loader2,
  AlertCircle,
  ChevronRight,
  RefreshCw,
  Save,
  HardDriveUpload,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

interface FileNode {
  name: string;
  type: "file" | "folder";
  children?: FileNode[];
  size?: string | number;
  path?: string;
}

function formatBytes(bytes: number, decimals = 2) {
  if (!+bytes) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

const FileTreeNode = ({
  node,
  depth = 0,
  source,
  onSelect,
  selectedFile,
}: {
  node: FileNode;
  depth?: number;
  source: "app" | "volume";
  onSelect: (path: string, source: "app" | "volume") => void;
  selectedFile?: { path: string; source: "app" | "volume" } | null;
}) => {
  const [open, setOpen] = useState(false);
  const isDir = node.type === "folder";
  const isSelected =
    selectedFile?.path === node.path && selectedFile?.source === source;

  if (!isDir) {
    return (
      <button
        className={`w-full flex items-center gap-2 py-1 px-2 rounded text-sm text-foreground text-left ${isSelected ? "bg-primary/20 text-primary font-medium" : "hover:bg-secondary/50"}`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => node.path && onSelect(node.path, source)}
      >
        <File className="w-4 h-4 text-muted-foreground shrink-0" />
        <span className="truncate">{node.name}</span>
        {node.size && (
          <span className="ml-auto text-xs text-muted-foreground font-mono">
            {node.size}
          </span>
        )}
      </button>
    );
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button
          className="w-full flex items-center gap-2 py-1 px-2 rounded hover:bg-secondary/50 text-sm font-medium text-foreground"
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
        >
          <ChevronRight
            className={`w-3 h-3 text-muted-foreground shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
          />
          {open ? (
            <FolderOpen className="w-4 h-4 text-primary shrink-0" />
          ) : (
            <Folder className="w-4 h-4 text-primary shrink-0" />
          )}
          <span className="truncate">{node.name}</span>
          {node.size && (
            <span className="ml-auto text-xs text-muted-foreground font-mono">
              {node.size}
            </span>
          )}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        {node.children?.map((child, i) => (
          <FileTreeNode
            key={`${child.name}-${i}`}
            node={child}
            depth={depth + 1}
            source={source}
            onSelect={onSelect}
            selectedFile={selectedFile}
          />
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
};

const AdminProjectsPanel = () => {
  const { apiBase } = useApiConfig();
  const { toast } = useToast();

  const [appTree, setAppTree] = useState<FileNode[] | null>(null);
  const [volumeTree, setVolumeTree] = useState<FileNode[] | null>(null);
  const [appLoading, setAppLoading] = useState(false);
  const [volumeLoading, setVolumeLoading] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);
  const [volumeError, setVolumeError] = useState<string | null>(null);
  const [appBaseDir, setAppBaseDir] = useState<string | null>(null);
  const [volumeBaseDir, setVolumeBaseDir] = useState<string | null>(null);

  const [syncLoading, setSyncLoading] = useState(false);
  const [cleanMaster, setCleanMaster] = useState(true);

  // Editor State
  const [selectedFile, setSelectedFile] = useState<{
    source: "app" | "volume";
    path: string;
  } | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [isFetchingFile, setIsFetchingFile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const buildTree = (filesList: any[]) => {
    const root: FileNode[] = [];
    for (const file of filesList) {
      const parts = file.path.split("/");
      let currentLevel = root;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const isFile = i === parts.length - 1;
        let existingNode = currentLevel.find((node) => node.name === part);
        if (!existingNode) {
          existingNode = {
            name: part,
            type: isFile ? "file" : "folder",
            children: isFile ? undefined : [],
            size: isFile ? formatBytes(file.size) : undefined,
            path: isFile ? file.path : undefined,
          };
          currentLevel.push(existingNode);
        }
        if (!isFile) {
          currentLevel = existingNode.children!;
        }
      }
    }
    const sortNodes = (nodes: FileNode[]) => {
      nodes.sort((a, b) => {
        if (a.type === b.type) return a.name.localeCompare(b.name);
        return a.type === "folder" ? -1 : 1;
      });
      nodes.forEach((node) => {
        if (node.children) sortNodes(node.children);
      });
    };
    sortNodes(root);
    return root;
  };

  const fetchSourceFiles = async (source: "app" | "volume") => {
    if (source === "app") {
      setAppLoading(true);
      setAppError(null);
    } else {
      setVolumeLoading(true);
      setVolumeError(null);
    }

    try {
      const res = await fetch(
        `${apiBase}/projects/admin/master-engine-files?source=${source}`,
        {
          credentials: "include",
        },
      );
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(
          errData.error ||
            `HTTP Error ${res.status}: Failed to fetch ${source} files`,
        );
      }
      const data = await res.json();
      const tree = buildTree(data.files || []);

      if (source === "app") {
        setAppTree(tree);
        setAppBaseDir(data.base_dir);
      } else {
        setVolumeTree(tree);
        setVolumeBaseDir(data.base_dir);
      }
    } catch (e: any) {
      if (source === "app") setAppError(e.message);
      else setVolumeError(e.message);
    } finally {
      if (source === "app") setAppLoading(false);
      else setVolumeLoading(false);
    }
  };

  const fetchAllFiles = () => {
    fetchSourceFiles("app");
    fetchSourceFiles("volume");
  };

  const handleSelectFile = async (path: string, source: "app" | "volume") => {
    setSelectedFile({ path, source });
    setIsFetchingFile(true);
    setFileContent("");
    try {
      const res = await fetch(
        `${apiBase}/projects/admin/master-engine-file?source=${source}&path=${encodeURIComponent(path)}`,
        { credentials: "include" },
      );
      if (!res.ok) {
        try {
          const errData = await res.json();
          setFileContent(`Error loading file: ${errData.error}`);
        } catch (e) {
          setFileContent(`HTTP Error ${res.status}: Failed to load file`);
        }
      } else {
        const data = await res.json();
        setFileContent(data.content);
      }
    } catch (e: any) {
      setFileContent(`Network error: ${e.message}`);
    } finally {
      setIsFetchingFile(false);
    }
  };

  const handleSaveFile = async () => {
    if (!selectedFile) return;
    setIsSaving(true);
    try {
      const res = await fetch(`${apiBase}/projects/admin/master-engine-file`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          source: selectedFile.source,
          path: selectedFile.path,
          content: fileContent,
        }),
      });

      if (!res.ok) {
        try {
          const errData = await res.json();
          toast({
            title: "Error",
            description: errData.error || `HTTP Error ${res.status}`,
            variant: "destructive",
          });
        } catch (e) {
          toast({
            title: "Error",
            description: `HTTP Error ${res.status}: Failed to save file`,
            variant: "destructive",
          });
        }
      } else {
        const data = await res.json();
        toast({
          title: "Saved",
          description: `${selectedFile.path} saved successfully.`,
        });
      }
    } catch (e: any) {
      toast({
        title: "Error",
        description: "Network error",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSync = async () => {
    setSyncLoading(true);
    try {
      const res = await fetch(`${apiBase}/setup/sync-volume`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ clean_master_engine: cleanMaster }),
      });

      const data = await res.json();
      if (res.ok) {
        toast({ title: "Success", description: data.message });
        fetchSourceFiles("volume"); // Refresh target volume file tree to show newly synced files
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to sync",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSyncLoading(false);
    }
  };

  useEffect(() => {
    fetchAllFiles();
  }, [apiBase]);

  return (
    <div className="flex-1 flex flex-col bg-background h-full overflow-hidden">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          File Explorer
        </h2>
        <div className="flex items-center gap-4">
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="clean-master"
              className="rounded border-gray-300 text-primary focus:ring-primary w-3.5 h-3.5"
              checked={cleanMaster}
              onChange={(e) => setCleanMaster(e.target.checked)}
            />
            <label
              htmlFor="clean-master"
              className="text-xs font-medium leading-none text-muted-foreground"
            >
              Clean old engine files before sync
            </label>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSync}
            disabled={syncLoading || volumeLoading}
            className="gap-2"
          >
            {syncLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <HardDriveUpload className="w-4 h-4" />
            )}
            Sync Repo to Volume
          </Button>
          <div className="w-px h-4 bg-border" />
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAllFiles}
            disabled={appLoading || volumeLoading}
          >
            {appLoading || volumeLoading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Refresh All
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* App Root Tree View (Left Pane) */}
        <div
          className={`flex flex-col h-full overflow-hidden w-1/4 border-r border-border shrink-0 bg-muted/10`}
        >
          <div className="px-3 py-2 border-b border-border bg-muted/30 text-xs font-semibold uppercase text-muted-foreground flex justify-between items-center shrink-0">
            <span>App Root (Local)</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={() => fetchSourceFiles("app")}
              disabled={appLoading}
            >
              <RefreshCw
                className={`w-3 h-3 ${appLoading ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
          {appBaseDir && (
            <div
              className="px-3 py-1 bg-muted/20 border-b border-border text-[10px] text-muted-foreground font-mono truncate shrink-0"
              title={appBaseDir}
            >
              {appBaseDir}
            </div>
          )}
          <ScrollArea className="flex-1">
            {appLoading ? (
              <div className="p-4 space-y-2 max-w-2xl">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-6 w-full" />
                ))}
              </div>
            ) : appError ? (
              <div className="p-4 flex items-center gap-2 text-destructive text-sm">
                <AlertCircle className="w-4 h-4" />
                {appError}
              </div>
            ) : appTree && appTree.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                No files found in App Root.
              </p>
            ) : (
              <div className="p-4">
                {appTree?.map((node, i) => (
                  <FileTreeNode
                    key={`${node.name}-${i}`}
                    node={node}
                    source="app"
                    onSelect={handleSelectFile}
                    selectedFile={selectedFile}
                  />
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Volume Tree View (Middle Pane) */}
        <div
          className={`flex flex-col h-full overflow-hidden w-1/4 border-r border-border shrink-0 bg-muted/10`}
        >
          <div className="px-3 py-2 border-b border-border bg-muted/30 text-xs font-semibold uppercase text-muted-foreground flex justify-between items-center shrink-0">
            <span>Volume (/user_projects)</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={() => fetchSourceFiles("volume")}
              disabled={volumeLoading}
            >
              <RefreshCw
                className={`w-3 h-3 ${volumeLoading ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
          {volumeBaseDir && (
            <div
              className="px-3 py-1 bg-muted/20 border-b border-border text-[10px] text-muted-foreground font-mono truncate shrink-0"
              title={volumeBaseDir}
            >
              {volumeBaseDir}
            </div>
          )}
          <ScrollArea className="flex-1">
            {volumeLoading ? (
              <div className="p-4 space-y-2 max-w-2xl">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-6 w-full" />
                ))}
              </div>
            ) : volumeError ? (
              <div className="p-4 flex items-center gap-2 text-destructive text-sm">
                <AlertCircle className="w-4 h-4" />
                {volumeError}
              </div>
            ) : volumeTree && volumeTree.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                No files found in Volume.
              </p>
            ) : (
              <div className="p-4">
                {volumeTree?.map((node, i) => (
                  <FileTreeNode
                    key={`${node.name}-${i}`}
                    node={node}
                    source="volume"
                    onSelect={handleSelectFile}
                    selectedFile={selectedFile}
                  />
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Editor View (Right Pane) */}
        {selectedFile ? (
          <div className="flex-1 flex flex-col h-full overflow-hidden bg-background">
            <div className="px-4 py-2 border-b border-border bg-muted/30 flex items-center justify-between shadow-sm">
              <span className="text-sm font-medium text-foreground truncate select-all">
                <span className="text-muted-foreground uppercase text-xs mr-2 border rounded px-1">
                  {selectedFile.source}
                </span>
                {selectedFile.path}
              </span>
              <Button
                size="sm"
                onClick={handleSaveFile}
                disabled={isFetchingFile || isSaving}
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save
              </Button>
            </div>
            {isFetchingFile ? (
              <div className="flex-1 flex items-center justify-center text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <textarea
                className="flex-1 w-full h-full p-4 font-mono text-sm leading-relaxed bg-background text-foreground resize-none focus:outline-none focus:ring-0 whitespace-pre"
                value={fileContent}
                onChange={(e) => setFileContent(e.target.value)}
                spellCheck={false}
              />
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-muted/5 text-muted-foreground min-w-0">
            <File className="w-12 h-12 mb-4 opacity-20" />
            <p>Select a file from either tree to edit its contents.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProjectsPanel;
