import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";
import { useApiConfig } from "@/lib/api-config";

const VercelCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { apiBase } = useApiConfig();
  const [error, setError] = useState("");

  useEffect(() => {
    const code = searchParams.get("code");
    
    if (!code) {
      setError("No authorization code received from Vercel.");
      return;
    }

    const exchangeCode = async () => {
      try {
        const redirectUri = window.location.origin + window.location.pathname;
        const res = await fetch(`${apiBase}/vercel/auth/callback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, redirect_uri: redirectUri }),
          credentials: "include",
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to connect to Vercel");
        }

        navigate("/web");
      } catch (err: any) {
        console.error("Vercel auth error:", err);
        setError(err.message || "Authentication failed");
      }
    };

    exchangeCode();
  }, [searchParams, apiBase, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-md w-full bg-destructive/10 border border-destructive/20 rounded-lg p-6 text-center">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-destructive mb-2">Connection Failed</h2>
          <p className="text-sm text-muted-foreground mb-6">{error}</p>
          <button onClick={() => navigate("/web")} className="px-4 py-2 bg-background border rounded-md">Return to Builder</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4"><Loader2 className="w-8 h-8 animate-spin text-primary" /><p className="text-sm">Connecting your Vercel account...</p></div>
  );
};
export default VercelCallback;