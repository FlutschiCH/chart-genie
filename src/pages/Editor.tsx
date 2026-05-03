import { useState, useCallback, useEffect } from "react";
import { Project } from "@/hooks/use-projects";
import { useApiConfig } from "@/lib/api-config";
import { Editor as MonacoEditor } from "@monaco-editor/react";
import {
  Folder,
  FolderOpen,
  File,
  ChevronRight,
  ChevronDown,
  Loader2,
  Save,
  ArrowLeft,
  RefreshCw,
  Search,
  FileCode,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useTheme } from "@/components/theme-provider";

interface FileNode {
  name: string;
  type: "file" | "folder";
  path: string; // The full path relative to project root
  children?: FileNode[];
}

// Helper to build paths if the backend tree doesn't include them
const addPathsToTree = (nodes: any[], currentPath = ""): FileNode[] => {
  return nodes.map((node) => {
    const path = currentPath ? `${currentPath}/${node.name}` : node.name;
    return {
      ...node,
      path,
      children: node.children ? addPathsToTree(node.children, path) : undefined,
    };
  });
};

const FileTreeNode = ({
  node,
  depth = 0,
  onSelectFile,
  selectedPath,
}: {
  node: FileNode;
  depth?: number;
  onSelectFile: (path: string) => void;
  selectedPath: string | null;
}) => {
  const [open, setOpen] = useState(false);
  const isDir = node.type === "folder";
  const isSelected = selectedPath === node.path;

  if (!isDir) {
    return (
      <button
        onClick={() => onSelectFile(node.path)}
        className={`w-full flex items-center gap-2 py-1 px-2 rounded text-sm text-left transition-colors ${
          isSelected
            ? "bg-primary/20 text-primary font-medium"
            : "hover:bg-secondary/50 text-foreground"
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        <File
          className={`w-4 h-4 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`}
        />
        <span className="truncate">{node.name}</span>
      </button>
    );
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button
          className="w-full flex items-center gap-2 py-1 px-2 rounded hover:bg-secondary/50 text-sm font-medium text-foreground text-left"
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
        >
          <ChevronRight
            className={`w-3 h-3 text-muted-foreground shrink-0 transition-transform ${
              open ? "rotate-90" : ""
            }`}
          />
          {open ? (
            <FolderOpen className="w-4 h-4 text-primary shrink-0" />
          ) : (
            <Folder className="w-4 h-4 text-primary shrink-0" />
          )}
          <span className="truncate">{node.name}</span>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        {node.children?.map((child, i) => (
          <FileTreeNode
            key={`${child.path}-${i}`}
            node={child}
            depth={depth + 1}
            onSelectFile={onSelectFile}
            selectedPath={selectedPath}
          />
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
};

export interface EditorProps {
  embedded?: boolean;
  defaultProject?: Project | null;
}

const Editor = ({ embedded = false, defaultProject = null }: EditorProps) => {
  const navigate = useNavigate();
  const { apiBase } = useApiConfig();
  const { theme } = useTheme();
  const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  const [selectedProject, setSelectedProject] = useState<Project | null>(
    defaultProject,
  );
  const [fileTree, setFileTree] = useState<FileNode[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);

  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState("");
  const [originalContent, setOriginalContent] = useState("");
  const [contentLoading, setContentLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [editorInstance, setEditorInstance] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Language detection
  const getLanguage = (path: string) => {
    const ext = path.split(".").pop()?.toLowerCase();
    switch (ext) {
      case "ts":
      case "tsx":
        return "typescript";
      case "js":
      case "jsx":
        return "javascript";
      case "json":
        return "json";
      case "css":
        return "css";
      case "html":
        return "html";
      case "md":
        return "markdown";
      default:
        return "plaintext";
    }
  };

  const fetchTree = useCallback(
    async (projectId: string) => {
      setFilesLoading(true);
      setFileTree([]);
      setSelectedPath(null);
      setFileContent("");
      try {
        const res = await fetch(`${apiBase}/projects/${projectId}/structure`, {
          credentials: "include",
        });
        if (!res.ok) throw new Error("Failed to fetch project structure");
        const data = await res.json();
        const rawTree = Array.isArray(data)
          ? data
          : data.structure || data.tree || [];
        setFileTree(addPathsToTree(rawTree));
      } catch (e: any) {
        toast({
          title: "Error",
          description: e.message,
          variant: "destructive",
        });
      } finally {
        setFilesLoading(false);
      }
    },
    [apiBase],
  );

  const handleEditorDidMount = (editor: any) => {
    setEditorInstance(editor);
  };

  const handleFormat = () => {
    editorInstance?.getAction("editor.action.formatDocument")?.run();
  };

  const handleSelectFile = async (path: string) => {
    if (!selectedProject) return;

    // Warn if unsaved changes
    if (fileContent !== originalContent) {
      if (!window.confirm("You have unsaved changes. Discard them?")) {
        return;
      }
    }

    setSelectedPath(path);
    setContentLoading(true);
    setFileContent("");
    setOriginalContent("");

    try {
      const res = await fetch(
        `${apiBase}/projects/${selectedProject.id}/file`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ path }),
        },
      );
      if (!res.ok) throw new Error("Failed to read file");
      const data = await res.json();
      const content = data.content || "";
      setFileContent(content);
      setOriginalContent(content);
    } catch (e: any) {
      toast({
        title: "Error reading file",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setContentLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedProject || !selectedPath) return;
    setSaving(true);
    try {
      const res = await fetch(
        `${apiBase}/projects/${selectedProject.id}/file`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            path: selectedPath,
            content: fileContent,
          }),
        },
      );
      if (!res.ok) throw new Error("Failed to save file");
      setOriginalContent(fileContent);
      toast({ title: "Success", description: "File saved" });
    } catch (e: any) {
      toast({
        title: "Error saving file",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePush = async () => {
    if (!selectedProject) return;
    if (!window.confirm("Are you sure you want to commit and force push to GitHub?")) return;
    
    setPushing(true);
    try {
      const res = await fetch(`${apiBase}/projects/${selectedProject.id}/push`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      
      if (!res.ok) throw new Error(data.error || "Failed to push");
      
      toast({ title: "Success", description: "Successfully pushed to GitHub" });
    } catch (e: any) {
      toast({
        title: "Push failed",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setPushing(false);
    }
  };

  const getFlatFiles = useCallback((nodes: FileNode[]): FileNode[] => {
    let flat: FileNode[] = [];
    for (const node of nodes) {
      if (node.type === "file") {
        flat.push(node);
      }
      if (node.children) {
        flat = flat.concat(getFlatFiles(node.children));
      }
    }
    return flat;
  }, []);

  const filteredFiles = searchQuery
    ? getFlatFiles(fileTree).filter((f) =>
        f.path.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : [];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (selectedPath && fileContent !== originalContent) {
          handleSave();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPath, fileContent, originalContent]);

  useEffect(() => {
    if (defaultProject && defaultProject.id !== selectedProject?.id) {
      setSelectedProject(defaultProject);
    }
  }, [defaultProject]);

  useEffect(() => {
    if (selectedProject?.id) {
      fetchTree(selectedProject.id);
    }
  }, [selectedProject?.id, fetchTree]);

  return (
    <div
      className={`flex flex-col bg-background overflow-hidden ${embedded ? "h-full" : "h-screen"}`}
    >
      {/* Header */}
      {!embedded && (
        <header className="h-14 border-b border-border flex items-center px-4 justify-between bg-card shrink-0">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/web")}
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="font-semibold flex items-center gap-2">
              Code Editor
              {selectedProject && (
                <>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    {selectedProject.name}
                  </span>
                </>
              )}
              {selectedPath && (
                <>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  <span className="font-mono text-sm text-primary">
                    {selectedPath}
                  </span>
                </>
              )}
            </h1>
          </div>

          {selectedPath && (
            <div className="flex items-center gap-2">
              {fileContent !== originalContent && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  Unsaved changes
                </span>
              )}
              <Button
                size="sm"
                onClick={handleSave}
                disabled={saving || fileContent === originalContent}
                className="gap-2"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save
              </Button>
            </div>
          )}
        </header>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-64 border-r border-border bg-card/50 flex flex-col shrink-0">
          {!selectedProject ? (
            <div className="p-4 flex flex-col gap-2 h-full items-center justify-center text-muted-foreground">
              <FolderOpen className="w-8 h-8 opacity-20 mb-2" />
              <p className="text-sm text-center">
                Select a project from the toolbar to view files
              </p>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="p-3 border-b border-border flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Files
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-foreground"
                  onClick={() =>
                    selectedProject && fetchTree(selectedProject.id)
                  }
                  disabled={filesLoading}
                  title="Reload file tree"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${filesLoading ? "animate-spin" : ""}`}
                  />
                </Button>
              </div>
              <div className="p-2 border-b border-border bg-muted/20">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search files..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-7 pl-7 pr-2 text-xs bg-background border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground"
                  />
                </div>
              </div>
              <ScrollArea className="flex-1 py-2">
                {filesLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                  </div>
                ) : searchQuery ? (
                  filteredFiles.length > 0 ? (
                    <div className="px-2 flex flex-col gap-0.5">
                      {filteredFiles.map((node, i) => (
                        <button
                          key={`${node.path}-${i}`}
                          onClick={() => handleSelectFile(node.path)}
                          className={`w-full flex items-center gap-2 py-1.5 px-2 rounded text-left transition-colors ${
                            selectedPath === node.path
                              ? "bg-primary/20 text-primary font-medium"
                              : "hover:bg-secondary/50 text-foreground"
                          }`}
                        >
                          <File
                            className={`w-4 h-4 shrink-0 ${selectedPath === node.path ? "text-primary" : "text-muted-foreground"}`}
                          />
                          <div className="flex flex-col min-w-0">
                            <span className="truncate text-sm leading-tight">
                              {node.name}
                            </span>
                            <span className="truncate text-[10px] text-muted-foreground leading-tight">
                              {node.path}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      No matching files
                    </div>
                  )
                ) : fileTree.length > 0 ? (
                  <div className="px-2">
                    {fileTree.map((node, i) => (
                      <FileTreeNode
                        key={`${node.path}-${i}`}
                        node={node}
                        onSelectFile={handleSelectFile}
                        selectedPath={selectedPath}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    No files found
                  </div>
                )}
              </ScrollArea>
            </div>
          )}
        </div>

        {/* Editor Area */}
        <div className="flex-1 bg-background flex flex-col relative">
          {!selectedProject ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground flex-col gap-4">
              <FolderOpen className="w-12 h-12 opacity-20" />
              <p>Select a project to start editing</p>
            </div>
          ) : !selectedPath ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground flex-col gap-4">
              <File className="w-12 h-12 opacity-20" />
              <p>Select a file to edit</p>
            </div>
          ) : contentLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <div className="h-9 border-b border-border bg-card/80 backdrop-blur flex items-center px-3 justify-between shrink-0">
                <div className="flex items-center gap-2 overflow-hidden">
                  <File className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="text-xs text-muted-foreground truncate font-mono">
                    {selectedPath}
                  </span>
                  {fileContent !== originalContent && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"
                      title="Unsaved changes"
                    />
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    onClick={handleFormat}
                    title="Format Document"
                  >
                    <FileCode className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-primary"
                    onClick={handlePush}
                    disabled={pushing || contentLoading}
                    title="Commit & Push to GitHub"
                  >
                    {pushing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    onClick={handleSave}
                    disabled={saving || fileContent === originalContent}
                    title="Save (Ctrl+S)"
                  >
                    {saving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                  </Button>
                </div>
              </div>
              <div className="flex-1 relative min-h-0">
                <MonacoEditor
                  height="100%"
                  language={getLanguage(selectedPath)}
                  theme={isDark ? "vs-dark" : "light"}
                  value={fileContent}
                  onChange={(val) => setFileContent(val || "")}
                  onMount={handleEditorDidMount}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    wordWrap: "on",
                    padding: { top: 16 },
                    scrollBeyondLastLine: false,
                    smoothScrolling: true,
                    cursorBlinking: "smooth",
                    automaticLayout: true,
                  }}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Editor;
