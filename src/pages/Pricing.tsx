import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Check, Github, Globe, ArrowRight, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import ProfileDropdown from "@/components/ProfileDropdown";
import cobuildLogo from "@/assets/cobuild_logo.png";
import SiteFooter from "@/components/SiteFooter";

const free = [
  "2 projects included",
  "Unlimited prompts",
  "1 GB storage per project",
  "GitHub repo access",
  "Live project link",
];

const extra = [
  "Buy projects one at a time",
  "Same unlimited prompts",
  "Same 1 GB storage",
  "Full GitHub & subdomain access",
  "Or donate to support CoBuild",
];

const Pricing = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background gradient-mesh">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 glass">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={cobuildLogo} alt="CoBuild" className="h-8 w-auto" />
          </Link>
          <div className="hidden md:flex items-center gap-6">
            <Link to="/web" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Web Builder
            </Link>
            <Link to="/coop" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Coop Chat
            </Link>
            <Link to="/pricing" className="text-sm font-medium text-foreground transition-colors">
              Pricing
            </Link>
          </div>
          {user ? (
            <ProfileDropdown />
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login">
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                  Sign In
                </Button>
              </Link>
              <Link to="/login">
                <Button size="sm" className="glow-cyan">Get Started</Button>
              </Link>
            </div>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-16 px-6 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-4">
            <span className="text-gradient">Simple, honest</span>{" "}
            <span className="text-foreground">pricing</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            No subscriptions. No hidden fees. Pay per project — or don't pay at all.
          </p>
        </motion.div>
      </section>

      {/* Cards */}
      <section className="px-6 pb-16">
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-6">
          {/* Free */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="rounded-xl border border-glow bg-gradient-to-b from-primary/10 to-primary/5 p-8 flex flex-col"
          >
            <h2 className="text-2xl font-bold text-foreground mb-1">Starter</h2>
            <p className="text-primary font-mono text-3xl font-extrabold mb-6">Free</p>
            <ul className="space-y-3 mb-8 flex-1">
              {free.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <Link to="/login">
              <Button className="w-full glow-cyan gap-2">
                Get Started <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </motion.div>

          {/* Extra */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="rounded-xl border border-glow bg-gradient-to-b from-accent/10 to-accent/5 p-8 flex flex-col"
          >
            <h2 className="text-2xl font-bold text-foreground mb-1">Extra Projects</h2>
            <p className="text-accent font-mono text-3xl font-extrabold mb-6">
              $1 <span className="text-base font-normal text-muted-foreground">/ project</span>
            </p>
            <ul className="space-y-3 mb-8 flex-1">
              {extra.map((e) => (
                <li key={e} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Check className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                  {e}
                </li>
              ))}
            </ul>
            <Button variant="outline" className="w-full border-glow hover:bg-secondary gap-2">
              <Heart className="w-4 h-4" /> Buy a Project
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Info blocks */}
      <section className="px-6 pb-32">
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="rounded-xl border border-glow bg-secondary/40 p-6 flex gap-4"
          >
            <div className="p-3 rounded-lg bg-secondary shrink-0 h-fit">
              <Github className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-bold text-foreground mb-1">Your code, always</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                You always have full access to your project's GitHub repository. Clone, fork, or download your code anytime — it's yours.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="rounded-xl border border-glow bg-secondary/40 p-6 flex gap-4"
          >
            <div className="p-3 rounded-lg bg-secondary shrink-0 h-fit">
              <Globe className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-bold text-foreground mb-1">Always online</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Every project gets a permanent live link at{" "}
                <code className="font-mono text-primary text-xs">yourproject.cobuild.ch</code>. Your site is always accessible, no extra hosting needed.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
};

export default Pricing;
