import { useState, useEffect } from "react";
import {
  Loader2,
  Trash2,
  Database,
  Github,
  FileWarning,
  CheckCircle2,
  XCircle,
  Folder,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useApiConfig } from "@/lib/api-config";
import { toast } from "@/hooks/use-toast";

interface CleanupStats {
  projects: any[];
  orphaned_files_count: number;
  github_repos: string[];
}

const AdminCleanupPanel = () => {
  const { apiBase } = useApiConfig();
  const [stats, setStats] = useState<CleanupStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [deleteFromGithub, setDeleteFromGithub] = useState(false);
  const [isDeletingProjects, setIsDeletingProjects] = useState(false);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/projects/admin/cleanup/stats`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      } else {
        toast({
          title: "Error",
          description: "Failed to load cleanup stats",
          variant: "destructive",
        });
      }
    } catch (e) {
      console.error(e);
      toast({
        title: "Error",
        description: "Failed to connect to server",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleCleanOrphanedFiles = async () => {
    if (
      !confirm(
        "Are you sure you want to permanently delete all orphaned files? This cannot be undone.",
      )
    )
      return;
    setCleaning(true);
    try {
      const res = await fetch(
        `${apiBase}/projects/admin/cleanup/orphaned-files`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );
      if (res.ok) {
        const data = await res.json();
        toast({ title: "Success", description: data.message });
        fetchStats(); // Refresh the counts
      } else {
        toast({
          title: "Error",
          description: "Failed to clean orphaned files",
          variant: "destructive",
        });
      }
    } catch (e) {
      console.error(e);
      toast({
        title: "Error",
        description: "Failed to connect to server",
        variant: "destructive",
      });
    } finally {
      setCleaning(false);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedProjects(stats?.projects.map((p) => p.id) || []);
    } else {
      setSelectedProjects([]);
    }
  };

  const handleSelect = (id: string) => {
    setSelectedProjects((prev) =>
      prev.includes(id) ? prev.filter((pId) => pId !== id) : [...prev, id],
    );
  };

  const handleBulkDelete = async () => {
    if (selectedProjects.length === 0) return;
    if (
      !confirm(
        `Are you sure you want to permanently delete ${selectedProjects.length} project(s)?\n\n${deleteFromGithub ? "WARNING: This will also delete the associated remote GitHub repositories!" : "This will only delete the projects from the database and local disk."}`,
      )
    )
      return;

    setIsDeletingProjects(true);
    let successCount = 0;
    let errorCount = 0;

    for (const projectId of selectedProjects) {
      try {
        const res = await fetch(
          `${apiBase}/projects/${projectId}?delete_github=${deleteFromGithub}`,
          {
            method: "DELETE",
            credentials: "include",
          },
        );
        if (res.ok) successCount++;
        else errorCount++;
      } catch (e) {
        errorCount++;
      }
    }

    toast({
      title: "Bulk Delete Complete",
      description: `Successfully deleted ${successCount} projects. ${errorCount > 0 ? `Failed to delete ${errorCount}.` : ""}`,
      variant: errorCount > 0 ? "destructive" : "default",
    });
    setSelectedProjects([]);
    fetchStats();
    setIsDeletingProjects(false);
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        Failed to load stats.
      </div>
    );
  }

  const dbProjectRepoUrls = new Set(
    stats.projects
      .map((p) => p.repo_url)
      .filter(Boolean)
      .map((url) =>
        url
          .replace(/^https?:\/\/[^@]+@/, "https://")
          .toLowerCase()
          .replace(/\.git$/, ""),
      ),
  );

  return (
    <div className="flex-1 overflow-auto bg-muted/20 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-semibold text-foreground tracking-tight mb-1">
            System Cleanup
          </h2>
          <p className="text-sm text-muted-foreground">
            Identify and remove orphaned files, and check connections between
            database projects and remote GitHub repositories.
          </p>
        </div>

        {/* Projects List Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Folder className="w-5 h-5 text-primary" />
              Manage Projects
            </CardTitle>
            <CardDescription>
              Select projects to delete them in bulk.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="border border-border rounded-lg max-h-[300px] overflow-y-auto bg-background">
              <table className="w-full text-sm text-left relative">
                <thead className="bg-muted/50 sticky top-0 z-10 shadow-sm border-b border-border">
                  <tr>
                    <th className="p-3 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={
                          selectedProjects.length > 0 &&
                          selectedProjects.length === stats.projects.length
                        }
                        ref={(input) => {
                          if (input)
                            input.indeterminate =
                              selectedProjects.length > 0 &&
                              selectedProjects.length < stats.projects.length;
                        }}
                        onChange={handleSelectAll}
                        className="w-4 h-4 rounded border-border cursor-pointer accent-primary"
                      />
                    </th>
                    <th className="p-3 font-medium text-foreground">
                      Project Name
                    </th>
                    <th className="p-3 font-medium text-foreground">
                      Repository
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stats.projects.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="p-8 text-center text-muted-foreground"
                      >
                        No projects found.
                      </td>
                    </tr>
                  ) : (
                    stats.projects.map((p) => (
                      <tr
                        key={p.id}
                        className="hover:bg-muted/50 transition-colors"
                      >
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={selectedProjects.includes(p.id)}
                            onChange={() => handleSelect(p.id)}
                            className="w-4 h-4 rounded border-border cursor-pointer accent-primary"
                          />
                        </td>
                        <td className="p-3 font-medium text-foreground">
                          {p.name || "Unnamed Project"}
                        </td>
                        <td
                          className="p-3 text-muted-foreground truncate max-w-[300px]"
                          title={p.repo_url}
                        >
                          {p.repo_url
                            ? p.repo_url
                                .split("github.com/")
                                .pop()
                                ?.replace(/\.git$/, "")
                            : "No Repo"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-4 pt-4">
              <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={deleteFromGithub}
                  onChange={(e) => setDeleteFromGithub(e.target.checked)}
                  className="w-4 h-4 rounded border-border cursor-pointer accent-primary"
                />
                Also delete remote GitHub repository
              </label>
              <Button
                variant="destructive"
                disabled={selectedProjects.length === 0 || isDeletingProjects}
                onClick={handleBulkDelete}
                className="gap-2 w-full sm:w-auto"
              >
                {isDeletingProjects ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                Delete Selected ({selectedProjects.length})
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Orphaned Files Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Database className="w-5 h-5 text-primary" />
                Database Files
              </CardTitle>
              <CardDescription>
                Files stored in the DB without an associated project
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border border-border rounded-lg bg-background">
                <div className="flex items-center gap-3">
                  <FileWarning
                    className={`w-8 h-8 ${stats.orphaned_files_count > 0 ? "text-destructive" : "text-muted-foreground"}`}
                  />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Orphaned Files
                    </p>
                    <p className="text-2xl font-bold text-foreground">
                      {stats.orphaned_files_count}
                    </p>
                  </div>
                </div>
                <Button
                  variant={
                    stats.orphaned_files_count > 0 ? "destructive" : "secondary"
                  }
                  disabled={stats.orphaned_files_count === 0 || cleaning}
                  onClick={handleCleanOrphanedFiles}
                  className="gap-2"
                >
                  {cleaning ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  Clean Up
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                When a project is forcefully deleted or corrupted, its files
                might occasionally remain in the database. Clearing these frees
                up disk and database space.
              </p>
            </CardContent>
          </Card>

          {/* Git Repos Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Github className="w-5 h-5 text-primary" />
                GitHub Repositories
              </CardTitle>
              <CardDescription>
                Overview of repositories linked to your connected GitHub account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">
                    Total Remote Repos:
                  </span>
                  <span className="text-sm font-bold bg-secondary px-2 py-1 rounded">
                    {stats.github_repos.length}
                  </span>
                </div>
                <div className="border border-border rounded-lg max-h-[300px] overflow-y-auto bg-background">
                  {stats.github_repos.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      No repositories found. Ensure your GitHub is connected.
                    </div>
                  ) : (
                    <ul className="divide-y divide-border">
                      {stats.github_repos.map((repoUrl) => {
                        const normalizedRepoUrl = repoUrl
                          .replace(/^https?:\/\/[^@]+@/, "https://")
                          .toLowerCase()
                          .replace(/\.git$/, "");
                        const isLinked =
                          dbProjectRepoUrls.has(normalizedRepoUrl);

                        return (
                          <li
                            key={repoUrl}
                            className="p-3 flex items-center justify-between gap-4 hover:bg-muted/50 transition-colors"
                          >
                            <span
                              className="text-sm text-foreground truncate flex-1"
                              title={repoUrl}
                            >
                              {repoUrl
                                .split("github.com/")
                                .pop()
                                ?.replace(/\.git$/, "") || repoUrl}
                            </span>
                            {isLinked ? (
                              <span className="flex items-center gap-1.5 text-xs text-green-500 font-medium whitespace-nowrap bg-green-500/10 px-2 py-1 rounded-full">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Linked
                              </span>
                            ) : (
                              <span className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium whitespace-nowrap bg-secondary px-2 py-1 rounded-full">
                                <XCircle className="w-3.5 h-3.5" />
                                Unlinked
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminCleanupPanel;
