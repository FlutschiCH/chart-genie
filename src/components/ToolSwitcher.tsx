import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Wrench, Globe, Users } from "lucide-react";

const tools = [
  { path: "/web", label: "Web Builder", icon: Globe },
  { path: "/coop", label: "Coop Chat", icon: Users },
];

const ToolSwitcher = () => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const current = tools.find((t) => location.pathname.startsWith(t.path)) || tools[0];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-secondary transition-colors"
        title="Switch tool"
      >
        <current.icon className="w-4 h-4 text-primary" />
        <span className="text-xs font-medium text-foreground hidden sm:inline">{current.label}</span>
        <Wrench className="w-3 h-3 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 w-44 rounded-lg border border-border bg-card shadow-xl z-50 overflow-hidden py-1">
          {tools.map((tool) => (
            <button
              key={tool.path}
              onClick={() => {
                setOpen(false);
                navigate(tool.path);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors ${
                current.path === tool.path
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-foreground hover:bg-secondary"
              }`}
            >
              <tool.icon className="w-4 h-4" />
              {tool.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ToolSwitcher;
