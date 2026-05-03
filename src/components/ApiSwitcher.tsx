import { useState, useRef, useEffect } from "react";
import { useApiConfig } from "@/lib/api-config";
import { useAuth } from "@/lib/auth";
import { Globe } from "lucide-react";

const ApiSwitcher = () => {
  const { endpoint, endpoints, setEndpoint } = useApiConfig();
  const [open, setOpen] = useState(false);
  const auth = useAuth() as any; // Cast to access optional logout safely
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const isAdmin = auth.user?.role === "admin";
  const isNgrok = isAdmin && endpoint.url.includes("ngrok");
  const isRailway = isAdmin && endpoint.url.includes("railway");
  const isLocalhost =
    isAdmin &&
    (endpoint.url.includes("localhost") || endpoint.url.includes("127.0.0.1"));

  const buttonClass = isNgrok
    ? "text-red-600 dark:text-red-400 hover:bg-red-500/10"
    : isRailway
      ? "text-green-600 dark:text-green-400 hover:bg-green-500/10"
      : isLocalhost
        ? "text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
        : "text-muted-foreground hover:text-foreground hover:bg-secondary";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors ${buttonClass}`}
        title="API Endpoint"
      >
        <Globe className="w-4 h-4" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-52 rounded-lg border border-border bg-card shadow-xl z-50 overflow-hidden py-1.5">
          {endpoints.map((ep) => (
            <button
              key={ep.label}
              onClick={() => {
                setEndpoint(ep);
                if (endpoint.url !== ep.url) {
                  // Clear auth cache when switching endpoints to prevent cross-db unauthorized errors
                  if (auth.logout) auth.logout();
                }
                setOpen(false);
              }}
              className={`flex w-full items-center px-4 py-2 text-sm transition-colors hover:bg-secondary ${
                endpoint.url === ep.url
                  ? "bg-secondary text-foreground font-medium"
                  : "text-muted-foreground"
              }`}
            >
              {ep.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ApiSwitcher;
