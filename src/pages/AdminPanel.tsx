import { useNavigate, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import {
  ArrowLeft,
  Loader2,
  FolderKanban,
  Users,
  Mail,
  Brain,
  GitMerge,
  HardDrive,
  Palette,
  CreditCard,
  Settings,
  Sliders,
  Terminal,
  Share2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ApiSwitcher from "@/components/ApiSwitcher";
import AdminProjectsPanel from "@/components/admin/AdminProjectsPanel";
import AdminUsersPanel from "@/components/admin/AdminUsersPanel";
import AdminMailPanel from "@/components/admin/AdminMailPanel";
import AdminBriefingPanel from "@/components/admin/AdminBriefingPanel";
import AdminDeployPanel from "@/components/admin/AdminDeployPanel";
import AdminDesignPanel from "@/components/admin/AdminDesignPanel";
import AdminStripePanel from "@/components/admin/AdminStripePanel";
import AdminSetupPanel from "@/components/admin/AdminSetupPanel";
import AdminSettingsPanel from "@/components/admin/AdminSettingsPanel";
import AdminTerminalPanel from "@/components/admin/AdminTerminalPanel";
import AdminSocialPanel from "@/components/admin/AdminSocialPanel";
import AdminCleanupPanel from "@/pages/AdminCleanupPanel";

type AdminSection =
  | "projects"
  | "users"
  | "mail"
  | "brain"
  | "deploy"
  | "design"
  | "stripe"
  | "setup"
  | "settings"
  | "terminal"
  | "social"
  | "cleanup";

const NAV_ITEMS: {
  key: AdminSection;
  label: string;
  icon: React.ElementType;
}[] = [
  { key: "projects", label: "Volume Explorer", icon: HardDrive },
  { key: "users", label: "Users", icon: Users },
  { key: "mail", label: "Mail", icon: Mail },
  { key: "brain", label: "Brain", icon: Brain },
  { key: "design", label: "Design", icon: Palette },
  { key: "deploy", label: "CoBuild Deploy", icon: GitMerge },
  { key: "stripe", label: "Stripe", icon: CreditCard },
  { key: "setup", label: "Setup", icon: Settings },
  { key: "settings", label: "Settings", icon: Sliders },
  { key: "terminal", label: "Terminal", icon: Terminal },
  { key: "social", label: "Social Media", icon: Share2 },
  { key: "cleanup", label: "Cleanup", icon: Trash2 },
];

const AdminPanel = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const section = (searchParams.get("tab") as AdminSection) || "projects";

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return <Navigate to="/web" replace />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-background border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate("/web")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-lg font-semibold text-foreground flex-1">
          Admin Panel
        </h1>
        <ApiSwitcher />
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar Nav */}
        <div className="w-48 border-r border-border flex flex-col py-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              onClick={() => setSearchParams({ tab: item.key })}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                section === item.key
                  ? "bg-primary/10 text-primary font-medium border-r-2 border-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              }`}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {section === "projects" && <AdminProjectsPanel />}
        {section === "users" && <AdminUsersPanel />}
        {section === "mail" && <AdminMailPanel />}
        {section === "brain" && <AdminBriefingPanel />}
        {section === "deploy" && <AdminDeployPanel />}
        {section === "design" && <AdminDesignPanel />}
        {section === "stripe" && <AdminStripePanel />}
        {section === "setup" && <AdminSetupPanel />}
        {section === "settings" && <AdminSettingsPanel />}
        {section === "terminal" && <AdminTerminalPanel />}
        {section === "social" && <AdminSocialPanel />}
        {section === "cleanup" && <AdminCleanupPanel />}
      </div>
    </div>
  );
};

export default AdminPanel;
