import { useEffect, useState } from "react";
import { Loader2, GitFork, Star, ExternalLink } from "lucide-react";
import { useApiConfig } from "@/lib/api-config";
import { cn } from "@/lib/utils";

interface Repo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string;
  stargazers_count: number;
  forks_count: number;
  private: boolean;
}

interface RepoListProps {
  className?: string;
}

const RepoList = ({ className }: RepoListProps) => {
  const { apiBase } = useApiConfig();
  const [repos, setRepos] = useState<Repo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchRepos = async () => {
      try {
        const res = await fetch(`${apiBase}/git/github/repos`, {
          credentials: "include",
        });

        if (!res.ok) {
          throw new Error("Failed to fetch repositories");
        }

        const data = await res.json();
        setRepos(Array.isArray(data) ? data : data.repos || []);
      } catch (err) {
        console.error("Repo fetch error:", err);
        setError("Could not load repositories");
      } finally {
        setLoading(false);
      }
    };

    fetchRepos();
  }, [apiBase]);

  if (loading) {
    return (
      <div className={cn("flex justify-center py-8", className)}>
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={cn(
          "mt-4 p-4 rounded-lg bg-destructive/10 text-destructive text-sm",
          className,
        )}
      >
        {error}
      </div>
    );
  }

  if (repos.length === 0) {
    return (
      <div
        className={cn("text-sm text-muted-foreground py-4 italic", className)}
      >
        No repositories found.
      </div>
    );
  }

  return (
    <div
      className={cn("space-y-3 mt-6 pt-6 border-t border-border", className)}
    >
      <h3 className="text-sm font-medium px-1">Your Repositories</h3>
      <div className="grid gap-3 max-h-96 overflow-y-auto pr-2">
        {repos.map((repo) => (
          <div
            key={repo.id}
            className="p-3 rounded-lg border border-border bg-card/50 flex items-center justify-between hover:bg-secondary/30 transition-colors"
          >
            <div className="min-w-0 flex-1 mr-4">
              <div className="flex items-center gap-2">
                <span className="font-medium truncate text-sm">
                  {repo.name}
                </span>
                {repo.private && (
                  <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded-full text-muted-foreground border border-border">
                    Private
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate mt-1">
                {repo.description || "No description"}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1" title="Stars">
                  <Star className="w-3 h-3" /> {repo.stargazers_count}
                </span>
                <span className="flex items-center gap-1" title="Forks">
                  <GitFork className="w-3 h-3" /> {repo.forks_count}
                </span>
              </div>
              <a
                href={repo.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 hover:bg-secondary rounded-md transition-colors text-muted-foreground hover:text-foreground"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RepoList;
