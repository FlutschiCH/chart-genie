/**
 * Sanitize a project name into a valid URL subdomain.
 * - Lowercases
 * - Replaces spaces and underscores with hyphens
 * - Strips non-alphanumeric/hyphen characters
 * - Collapses multiple hyphens
 * - Trims leading/trailing hyphens
 */
export function sanitizeSubdomain(name: string): string {
  return name
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Build the preview URL for a project using wildcard subdomains.
 */
export function getProjectPreviewUrl(projectName: string, projectId: string, apiBase: string, userId?: string): string {
  if (apiBase.includes("ngrok") || apiBase.includes("code-server")) {
    return `${apiBase.replace(/\/$/, "")}/?p_id=${projectId}${userId ? `&u_id=${userId}` : ""}`;
  }
  const subdomain = sanitizeSubdomain(projectName);
  const params = new URLSearchParams({ p_id: projectId });
  if (userId) params.set("u_id", userId);
  return `https://${subdomain}.cobuild.ch?${params.toString()}`;
}
