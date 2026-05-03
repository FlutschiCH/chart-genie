import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, GitMerge, History, RotateCcw, GitCommit } from "lucide-react";
import { useApiConfig } from "@/lib/api-config";

interface Branch {
  name: string;
  commit: {
    sha: string;
    url: string;
  };
}

interface Commit {
  hash: string;
  author: string;
  date: string;
  message: string;
}

const REPO_URL = "https://github.com/FlutschiCH/CoBuild.git";
const PROJECT_ID = "8c301050-8b99-4c28-a149-be575c47de17";

const AdminDeployPanel = () => {
  const { toast } = useToast();
  const { apiBase } = useApiConfig();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [head, setHead] = useState<string>("develop");
  const [base, setBase] = useState<string>("main");
  const [loadingBranches, setLoadingBranches] = useState(true);
  const [isMerging, setIsMerging] = useState(false);
  const [isForce, setIsForce] = useState(false);

  const [historyBranch, setHistoryBranch] = useState<string>("main");
  const [commits, setCommits] = useState<Commit[]>([]);
  const [loadingCommits, setLoadingCommits] = useState(false);

  useEffect(() => {
    const fetchBranches = async () => {
      setLoadingBranches(true);
      try {
        const url = new URL(`${apiBase}/git/branches`);
        url.searchParams.append("repo_url", REPO_URL);
        const response = await fetch(url.toString(), {
          credentials: "include",
        });
        if (!response.ok) throw new Error("Failed to fetch branches");
        const data = await response.json();
        setBranches(data);
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Failed to fetch branches",
          description: "Could not load branch information from the repository.",
        });
      } finally {
        setLoadingBranches(false);
      }
    };
    fetchBranches();
  }, [toast, apiBase]);

  useEffect(() => {
    if (!historyBranch) return;
    const fetchCommits = async () => {
      setLoadingCommits(true);
      try {
        const url = new URL(`${apiBase}/git/commits`);
        url.searchParams.append("repo_url", REPO_URL);
        url.searchParams.append("branch", historyBranch);
        const response = await fetch(url.toString(), {
          credentials: "include",
        });
        if (!response.ok) throw new Error("Failed to fetch commits");
        const data = await response.json();
        setCommits(data.commits || []);
      } catch (error) {
        console.error(error);
        setCommits([]);
      } finally {
        setLoadingCommits(false);
      }
    };
    fetchCommits();
  }, [historyBranch, apiBase]);

  const handleMerge = async () => {
    if (!head || !base) {
      toast({
        variant: "destructive",
        title: "Selection required",
        description: "Please select both a source and a target branch.",
      });
      return;
    }
    if (head === base) {
      toast({
        variant: "destructive",
        title: "Invalid selection",
        description: "Source and target branches cannot be the same.",
      });
      return;
    }

    if (isForce) {
      if (
        !window.confirm(
          `Are you sure you want to FORCE merge?\n\nThis will completely overwrite the ${base} branch with the ${head} branch and discard any diverging changes.`,
        )
      ) {
        return;
      }
    }

    setIsMerging(true);
    try {
      const response = await fetch(`${apiBase}/git/merge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repo_url: REPO_URL,
          head,
          base,
          force: isForce,
        }),
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Merge failed");

      toast({
        title: "Merge successful",
        description: data.message,
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Merge failed",
        description: error.message || "An unknown error occurred.",
      });
    } finally {
      setIsMerging(false);
    }
  };

  const handleReset = async (sha: string) => {
    if (
      !window.confirm(
        `Are you sure you want to revert ${historyBranch} to this stage?\n\nThis will force reset the branch to commit ${sha.substring(0, 7)}.`,
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`${apiBase}/git/revert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: PROJECT_ID,
          commitHash: sha,
        }),
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Reset failed");

      toast({ title: "Revert successful", description: data.message });
      // Refresh commits
      const currentBranch = historyBranch;
      setHistoryBranch("");
      setTimeout(() => setHistoryBranch(currentBranch), 100);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Revert failed",
        description: error.message,
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 bg-secondary/30">
      <div className="max-w-2xl mx-auto w-full">
        <h2 className="text-2xl font-bold mb-2 text-foreground">
          Deploy Main Project
        </h2>
        <p className="text-muted-foreground mb-6">
          Merge branches for the main repository ({REPO_URL}).
        </p>

        <div className="bg-background p-6 rounded-lg border border-border">
          {loadingBranches ? (
            <div className="flex items-center justify-center text-muted-foreground">
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              <span>Loading branches...</span>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-center gap-4">
                <div className="flex-1">
                  <label
                    htmlFor="head-branch"
                    className="text-sm font-medium text-muted-foreground mb-2 block"
                  >
                    Merge from (Head)
                  </label>
                  <Select value={head} onValueChange={setHead}>
                    <SelectTrigger id="head-branch">
                      <SelectValue placeholder="Select source branch" />
                    </SelectTrigger>
                    <SelectContent>
                      {branches.map((branch) => (
                        <SelectItem key={branch.name} value={branch.name}>
                          {branch.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="pt-8">
                  <GitMerge className="w-8 h-8 text-muted-foreground" />
                </div>

                <div className="flex-1">
                  <label
                    htmlFor="base-branch"
                    className="text-sm font-medium text-muted-foreground mb-2 block"
                  >
                    Into (Base)
                  </label>
                  <Select value={base} onValueChange={setBase}>
                    <SelectTrigger id="base-branch">
                      <SelectValue placeholder="Select target branch" />
                    </SelectTrigger>
                    <SelectContent>
                      {branches.map((branch) => (
                        <SelectItem key={branch.name} value={branch.name}>
                          {branch.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-2 bg-destructive/10 p-3 rounded-md border border-destructive/20">
                <input 
                  type="checkbox" 
                  id="force-merge" 
                  checked={isForce}
                  onChange={(e) => setIsForce(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-destructive focus:ring-destructive"
                />
                <label htmlFor="force-merge" className="text-sm font-medium text-destructive cursor-pointer select-none">
                  Force merge (Completely overwrite {base} with {head})
                </label>
              </div>

              <Button
                onClick={handleMerge}
                disabled={isMerging || loadingBranches || !head || !base}
                className="w-full"
              >
                {isMerging ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <GitMerge className="w-4 h-4 mr-2" />
                )}
                Merge {head} into {base}
              </Button>
            </div>
          )}
        </div>

        {/* History & Revert Section */}
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <History className="w-5 h-5" /> Branch History
            </h3>
            <div className="w-48">
              <Select value={historyBranch} onValueChange={setHistoryBranch}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch.name} value={branch.name}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="bg-background rounded-lg border border-border overflow-hidden">
            {loadingCommits ? (
              <div className="p-8 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : commits.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">
                No commits found.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {commits.map((commit) => (
                  <div
                    key={commit.hash}
                    className="p-4 flex items-start gap-4 hover:bg-secondary/20 transition-colors group"
                  >
                    <GitCommit className="w-5 h-5 text-muted-foreground mt-1 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {commit.message}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <span className="font-mono bg-secondary px-1.5 py-0.5 rounded text-foreground">
                          {commit.hash.substring(0, 7)}
                        </span>
                        <span>•</span>
                        <span>{commit.author}</span>
                        <span>•</span>
                        <span>{new Date(commit.date).toLocaleString()}</span>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity h-8 text-xs gap-1.5"
                      onClick={() => handleReset(commit.hash)}
                    >
                      <RotateCcw className="w-3 h-3" /> Revert to this
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDeployPanel;
