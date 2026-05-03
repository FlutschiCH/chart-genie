import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { useApiConfig } from "@/lib/api-config";
import {
  LogOut,
  User,
  Shield,
  CreditCard,
  ChevronDown,
  HelpCircle,
  ShieldCheck,
  Zap,
  Key,
  Sun,
  Moon,
} from "lucide-react";
import { isCobuildDomain } from "@/lib/global-configs";
import { useTheme } from "@/components/theme-provider";

const formatLimit = (limit: number): string => {
  if (limit > 900000) return "Unlimited";
  if (limit >= 10000) return "10k+";
  if (limit >= 1000) return `${Math.floor(limit / 1000)}k+`;
  return limit.toString();
};

const roleColors: Record<string, string> = {
  admin: "bg-destructive/20 text-destructive",
  moderator: "bg-accent/20 text-accent",
  user: "bg-primary/20 text-primary",
};

const ProfileDropdown = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { endpoint, setEndpoint, endpoints, apiBase } = useApiConfig();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [isUp, setIsUp] = useState<boolean | null>(null);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (!open) return;

    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const shouldRenderStatus = user?.role === "admin" && !isCobuildDomain();

  useEffect(() => {
    if (!shouldRenderStatus) return;

    const checkStatus = async () => {
      try {
        const res = await fetch(`${apiBase}/ok`);
        if (res.status >= 500) setIsUp(false);
        else setIsUp(true);
      } catch (error) {
        setIsUp(false);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, [shouldRenderStatus]);

  if (!user) return null;

  const initials = user.email
    ? user.email.slice(0, 2).toUpperCase()
    : user.id.slice(0, 2).toUpperCase();

  const roleBadgeClass = roleColors[user.role] || roleColors.user;

  const isAdmin = user.role === "admin";
  const isNgrok = isAdmin && endpoint.url.includes("ngrok");
  const isRailway = isAdmin && endpoint.url.includes("railway");

  const menuContainerClass = isNgrok
    ? "border-red-200 dark:border-red-500/50 bg-red-50/95 dark:bg-red-950/95 shadow-red-900/20 dark:shadow-red-900/50"
    : isRailway
      ? "border-green-200 dark:border-green-500/50 bg-green-50/95 dark:bg-green-950/95 shadow-green-900/20 dark:shadow-green-900/50"
      : "border-border bg-card shadow-black/10 dark:shadow-black/30";

  const headerClass = isNgrok
    ? "bg-red-500/10 border-red-200 dark:border-red-500/30"
    : isRailway
      ? "bg-green-500/10 border-green-200 dark:border-green-500/30"
      : "bg-secondary/30 border-border";

  const dividerClass = isNgrok
    ? "border-red-200 dark:border-red-500/30"
    : isRailway
      ? "border-green-200 dark:border-green-500/30"
      : "border-border";

  return (
    <div className="flex items-center gap-3">
      {shouldRenderStatus && (
        <div
          className={`w-2 h-2 rounded-full shrink-0 transition-all duration-300 ${
            isUp === null
              ? "bg-yellow-500 animate-pulse"
              : isUp
                ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"
                : "bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]"
          }`}
          title={
            isUp === null
              ? "Checking backend status..."
              : isUp
                ? "Backend is UP"
                : "Backend is DOWN"
          }
        />
      )}
      <div ref={ref} className="relative">
        <button
          onClick={() => setOpen((v) => !v)}
          className={`flex items-center gap-2 px-2 py-1 rounded-lg transition-colors group ${
            isNgrok
              ? "hover:bg-red-500/10"
              : isRailway
                ? "hover:bg-green-500/10"
                : "hover:bg-secondary/80"
          }`}
        >
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold transition-all ${
              isNgrok
                ? "bg-gradient-to-br from-red-500/20 to-red-500/5 dark:from-red-500/30 dark:to-red-500/10 text-red-600 dark:text-red-400 ring-1 ring-red-500/40 group-hover:ring-red-500/60"
                : isRailway
                  ? "bg-gradient-to-br from-green-500/20 to-green-500/5 dark:from-green-500/30 dark:to-green-500/10 text-green-600 dark:text-green-400 ring-1 ring-green-500/40 group-hover:ring-green-500/60"
                  : "bg-gradient-to-br from-primary/30 to-accent/20 text-primary ring-1 ring-primary/20 group-hover:ring-primary/40"
            }`}
          >
            {initials}
          </div>
          <ChevronDown
            className={`w-3 h-3 transition-transform duration-200 ${open ? "rotate-180" : ""} ${
              isNgrok
                ? "text-red-400/70"
                : isRailway
                  ? "text-green-400/70"
                  : "text-muted-foreground"
            }`}
          />
        </button>

        {open && (
          <div
            className={`absolute right-0 top-full mt-2 w-72 rounded-xl border shadow-2xl z-[100] overflow-hidden backdrop-blur-sm ${menuContainerClass}`}
          >
            {/* User Info Header */}
            <div className={`px-4 py-4 border-b ${headerClass}`}>
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold ring-1 ${
                    isNgrok
                      ? "bg-gradient-to-br from-red-500/20 to-red-500/5 dark:from-red-500/30 dark:to-red-500/10 text-red-600 dark:text-red-400 ring-red-500/40"
                      : isRailway
                        ? "bg-gradient-to-br from-green-500/20 to-green-500/5 dark:from-green-500/30 dark:to-green-500/10 text-green-600 dark:text-green-400 ring-green-500/40"
                        : "bg-gradient-to-br from-primary/30 to-accent/20 text-primary ring-primary/20"
                  }`}
                >
                  {initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {user.email || `User ${user.id.slice(0, 8)}`}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${roleBadgeClass}`}
                    >
                      <Shield className="w-2.5 h-2.5" />
                      {user.role}
                    </span>
                    {user.subscription_plan &&
                      user.subscription_plan !== "none" && (
                        <span className="text-[10px] text-muted-foreground capitalize">
                          {user.subscription_plan}
                        </span>
                      )}
                  </div>
                </div>
              </div>
              {(user as any).available_prompts !== undefined && (
                <div className="mt-4 flex items-center justify-between bg-primary/10 border border-primary/20 px-3 py-2.5 rounded-lg shadow-sm">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-primary fill-primary" />
                    Prompts Left
                  </span>
                  <span className="text-sm font-mono font-bold text-primary drop-shadow-sm">
                    {(user as any).prompt_limit > 900000 ||
                    (user as any).available_prompts > 900000
                      ? "Unlimited"
                      : `${(user as any).available_prompts.toString()} / ${formatLimit(
                          (user as any).prompt_limit || 10,
                        )}`}
                  </span>
                </div>
              )}
            </div>

            {/* API Endpoint Switcher (admin only) */}
            {user.role === "admin" && (
              <div className={`border-b py-1.5 ${dividerClass}`}>
                <p className="px-4 py-1 text-[10px] font-semibold uppercase text-muted-foreground tracking-wider">
                  API Endpoint
                </p>
                {endpoints.map((ep) => {
                  const isSelected = ep.url === endpoint.url;
                  const highlightClass = isSelected
                    ? isNgrok
                      ? "text-red-600 dark:text-red-400 bg-red-500/20"
                      : isRailway
                        ? "text-green-600 dark:text-green-400 bg-green-500/20"
                        : "text-primary bg-primary/10"
                    : isNgrok
                      ? "text-foreground hover:bg-red-100 dark:hover:bg-red-500/10"
                      : isRailway
                        ? "text-foreground hover:bg-green-100 dark:hover:bg-green-500/10"
                        : "text-foreground hover:bg-secondary";
                  const dotClass = isSelected
                    ? isNgrok
                      ? "bg-red-500"
                      : isRailway
                        ? "bg-green-500"
                        : "bg-primary"
                    : "bg-muted-foreground/40";

                  return (
                    <button
                      key={ep.url}
                      onClick={() => {
                        setEndpoint(ep);
                        setOpen(false);
                        window.location.reload();
                      }}
                      className={`w-full flex items-center gap-2.5 px-4 py-2 text-sm transition-colors ${highlightClass}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${dotClass}`}
                      />
                      {ep.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* API Provider Switcher (if they have BYOK) */}
            {(user as any).has_own_key && (
              <div className={`border-b py-1.5 ${dividerClass}`}>
                <p className="px-4 py-1 text-[10px] font-semibold uppercase text-muted-foreground tracking-wider">
                  AI Provider
                </p>
                <button
                  onClick={async () => {
                    try {
                      await fetch(`${apiBase}/auth/profile`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ use_own_key: true }),
                        credentials: "include",
                      });
                      window.location.reload();
                    } catch (e) {}
                  }}
                  className={`w-full flex items-center gap-2.5 px-4 py-2 text-sm transition-colors ${
                    (user as any).use_own_key
                      ? isNgrok
                        ? "text-red-600 dark:text-red-400 bg-red-500/20"
                        : isRailway
                          ? "text-green-600 dark:text-green-400 bg-green-500/20"
                          : "text-primary bg-primary/10"
                      : isNgrok
                        ? "text-foreground hover:bg-red-100 dark:hover:bg-red-500/10"
                        : isRailway
                          ? "text-foreground hover:bg-green-100 dark:hover:bg-green-500/10"
                          : "text-foreground hover:bg-secondary"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      (user as any).use_own_key ? (isNgrok ? "bg-red-500" : isRailway ? "bg-green-500" : "bg-primary") : "bg-muted-foreground/40"
                    }`}
                  />
                  <Key className="w-3.5 h-3.5" />
                  Personal Key (Unlimited)
                </button>
                <button
                  onClick={async () => {
                    try {
                      await fetch(`${apiBase}/auth/profile`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ use_own_key: false }),
                        credentials: "include",
                      });
                      window.location.reload();
                    } catch (e) {}
                  }}
                  className={`w-full flex items-center gap-2.5 px-4 py-2 text-sm transition-colors ${
                    !(user as any).use_own_key
                      ? isNgrok
                        ? "text-red-600 dark:text-red-400 bg-red-500/20"
                        : isRailway
                          ? "text-green-600 dark:text-green-400 bg-green-500/20"
                          : "text-primary bg-primary/10"
                      : isNgrok
                        ? "text-foreground hover:bg-red-100 dark:hover:bg-red-500/10"
                        : isRailway
                          ? "text-foreground hover:bg-green-100 dark:hover:bg-green-500/10"
                          : "text-foreground hover:bg-secondary"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      !(user as any).use_own_key ? (isNgrok ? "bg-red-500" : isRailway ? "bg-green-500" : "bg-primary") : "bg-muted-foreground/40"
                    }`}
                  />
                  <Zap className="w-3.5 h-3.5" />
                  CoBuild AI
                </button>
              </div>
            )}

            {/* Admin */}
            {user.role === "admin" && (
              <div className={`border-b py-1.5 ${dividerClass}`}>
                <DropdownItem
                  icon={ShieldCheck}
                  label="Admin Panel"
                  onClick={() => {
                    setOpen(false);
                    navigate("/admin");
                  }}
                  isNgrok={isNgrok}
                  isRailway={isRailway}
                />
              </div>
            )}

            {/* Menu Items */}
            <div className="py-1.5">
              <DropdownItem
                icon={theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches) ? Sun : Moon}
                label={theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "Light Mode" : "Dark Mode"}
                onClick={() => {
                  const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
                  setTheme(isDark ? "light" : "dark");
                }}
                isNgrok={isNgrok}
                isRailway={isRailway}
              />
              <DropdownItem
                icon={User}
                label="Profile"
                onClick={() => {
                  setOpen(false);
                  navigate("/profile");
                }}
                isNgrok={isNgrok}
                isRailway={isRailway}
              />
              <DropdownItem
                icon={CreditCard}
                label="Upgrade"
                onClick={() => {
                  setOpen(false);
                  navigate("/upgrade");
                }}
                isNgrok={isNgrok}
                isRailway={isRailway}
              />
              <DropdownItem
                icon={HelpCircle}
                label="Help & Support"
                onClick={() => {
                  setOpen(false);
                  window.open("https://discord.gg/D3UBzzkNHa", "_blank");
                }}
                isNgrok={isNgrok}
                isRailway={isRailway}
              />
            </div>

            {/* Logout */}
            <div className={`border-t py-1.5 ${dividerClass}`}>
              <DropdownItem
                icon={LogOut}
                label="Log out"
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                danger
                isNgrok={isNgrok}
                isRailway={isRailway}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const DropdownItem = ({
  icon: Icon,
  label,
  onClick,
  danger,
  isNgrok,
  isRailway,
}: {
  icon: React.ElementType;
  label: string;
  onClick?: () => void;
  danger?: boolean;
  isNgrok?: boolean;
  isRailway?: boolean;
}) => {
  const hoverClass = danger
    ? "hover:bg-destructive/10 text-destructive"
    : isNgrok
      ? "hover:bg-red-100 dark:hover:bg-red-500/20 text-foreground"
      : isRailway
        ? "hover:bg-green-100 dark:hover:bg-green-500/20 text-foreground"
        : "hover:bg-secondary text-foreground";

  const iconClass = danger
    ? "text-destructive"
    : isNgrok
      ? "text-red-600 dark:text-red-400"
      : isRailway
        ? "text-green-600 dark:text-green-400"
        : "text-muted-foreground";

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-4 py-2 text-sm transition-colors ${hoverClass}`}
    >
      <Icon className={`w-4 h-4 ${iconClass}`} />
      {label}
    </button>
  );
};

export default ProfileDropdown;
