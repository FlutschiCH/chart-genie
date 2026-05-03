import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";
import { useApiConfig } from "@/lib/api-config";

const GitHubCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { apiBase } = useApiConfig();
  const [error, setError] = useState("");

  useEffect(() => {
    const code = searchParams.get("code");
    if (!code) {
      setError("No authorization code received from GitHub.");
      return;
    }

    const exchangeCode = async () => {
      try {
        const res = await fetch(`${apiBase}/git/auth/github/callback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
          credentials: "include",
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to exchange code for token");
        }

        // Token is now stored in the backend DB associated with the user
        // We just notify the app and redirect
        window.dispatchEvent(new Event("github_connected"));
        navigate("/profile");

      } catch (err: any) {
        console.error("GitHub auth error:", err);
        setError(err.message || "Authentication failed");
      }
    };

    exchangeCode();
  }, [searchParams, apiBase, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-md w-full bg-destructive/10 border border-destructive/20 rounded-lg p-6 text-center">
          <div className="flex justify-center mb-4">
            <AlertCircle className="w-10 h-10 text-destructive" />
          </div>
          <h2 className="text-lg font-semibold text-destructive mb-2">
            Connection Failed
          </h2>
          <p className="text-sm text-muted-foreground mb-6">{error}</p>
          <button
            onClick={() => navigate("/profile")}
            className="px-4 py-2 bg-background hover:bg-secondary border border-border rounded-md text-sm font-medium transition-colors"
          >
            Return to Profile
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground animate-pulse">
        Connecting your GitHub account...
      </p>
    </div>
  );
};

export default GitHubCallback;
