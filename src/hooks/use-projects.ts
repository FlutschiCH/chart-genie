import { useState, useEffect, useCallback } from "react";
import { useApiConfig } from "@/lib/api-config";

export interface Project {
  id: string;
  name: string;
  repo_url?: string;
  metanet_url?: string;
  project_type?: string;
  git_pages_url?: string;
}

export function useProjects() {
  const { apiBase } = useApiConfig();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/projects`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch projects");
      const data = await res.json();
      setProjects(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [apiBase]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const createProject = useCallback(async (payload: { prompt?: string; repo_url?: string }): Promise<Project | null> => {
    try {
      const res = await fetch(`${apiBase}/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to create project");
      }
      const data = await res.json();
      const newProject: Project = {
        id: data.project_id,
        name: data.name,
      };
      await fetchProjects();
      return newProject;
    } catch (e: any) {
      console.error("Create project error:", e);
      return null;
    }
  }, [apiBase, fetchProjects]);

  const deleteProject = useCallback(async (id: string): Promise<void> => {
    try {
      const res = await fetch(`${apiBase}/projects/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete project");
      await fetchProjects();
    } catch (e: any) {
      console.error("Delete project error:", e);
    }
  }, [apiBase, fetchProjects]);

  return { projects, loading, error, refetch: fetchProjects, createProject, deleteProject };
}
