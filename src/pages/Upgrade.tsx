import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Loader2, MessageSquare, Zap } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useApiConfig } from "@/lib/api-config";
import { Button } from "@/components/ui/button";
import SiteFooter from "@/components/SiteFooter";
import { toast } from "@/hooks/use-toast";
import { PRODUCTS } from "@/lib/products";

const Upgrade = () => {
  const { user } = useAuth();
  const { apiBase } = useApiConfig();
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);

  const handleCheckout = async (
    priceId: string,
    mode: "subscription" | "payment",
  ) => {
    if (!user) {
      navigate("/login");
      return;
    }

    setLoading(priceId);
    try {
      const endpoint = "/stripe/create-checkout-session";

      const res = await fetch(`${apiBase}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceId,
          mode,
          itemType: mode === "subscription" ? "plan" : "tokens",
        }),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to initiate checkout");
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      console.error("Checkout error:", err);
      toast({
        title: "Checkout Error",
        description: err.message || "Failed to connect to payment provider.",
        variant: "destructive",
      });
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-background gradient-mesh flex flex-col">
      <div className="max-w-5xl mx-auto w-full px-6 py-12 flex-1">
        <div className="mb-8 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">
            Upgrade Your Plan
          </h1>
        </div>

        <div
          className={`grid gap-8 ${PRODUCTS.length === 1 ? "max-w-sm mx-auto" : "md:grid-cols-3"}`}
        >
          {PRODUCTS.map((product) => (
            <div
              key={product.id}
              className={`rounded-xl p-8 flex flex-col relative overflow-hidden ${
                product.highlight
                  ? "border border-primary/40 bg-card/50 shadow-lg shadow-primary/10"
                  : "border border-border bg-card/30"
              }`}
            >
              {product.highlight && (
                <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">
                  {product.highlight}
                </div>
              )}
              <div className="mb-6">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center mb-4 ${
                    product.highlight
                      ? "bg-primary/20 text-primary"
                      : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {product.icon === "zap" ? (
                    <Zap className="w-5 h-5" />
                  ) : (
                    <MessageSquare className="w-5 h-5" />
                  )}
                </div>
                <h2 className="text-2xl font-bold mb-2">{product.name}</h2>
                <p className="text-muted-foreground">{product.description}</p>
              </div>
              <div className="mb-6">
                <span className="text-4xl font-bold">{product.price}</span>
                <span className="text-muted-foreground">
                  {product.interval}
                </span>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {product.features.map((feature) => (
                  <li
                    key={feature}
                    className={`flex items-center gap-2 text-sm ${
                      !product.highlight ? "text-muted-foreground" : ""
                    }`}
                  >
                    <Check
                      className={`w-4 h-4 ${product.highlight ? "text-primary" : ""}`}
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Button
                variant={product.highlight ? "default" : "outline"}
                className={`w-full ${product.highlight ? "glow-cyan" : ""}`}
                onClick={() => handleCheckout(product.stripeId, product.mode)}
                disabled={!!loading}
              >
                {loading === product.stripeId ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  product.buttonText
                )}
              </Button>
            </div>
          ))}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
};

export default Upgrade;
