import { useRef, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TerminalLine {
  id: number;
  text: string;
  timestamp: number;
}

interface TerminalPanelProps {
  lines: TerminalLine[];
  connected: boolean;
}

export default function TerminalPanel({ lines, connected }: TerminalPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  return (
    <div className="flex flex-col border-t border-border bg-card">
      {/* Header */}
      <div className="flex items-center justify-between h-8 px-3 bg-muted/50 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">Terminal</span>
          <span
            className={`w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-red-500"}`}
            // title={connected ? "Connected" : "Disconnected"}
          />
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="w-6 h-6 text-muted-foreground hover:text-foreground"
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </Button>
      </div>

      {/* Content */}
      {!collapsed && (
        <div ref={scrollRef} className="h-36 overflow-y-auto p-2 font-mono text-xs text-emerald-500 dark:text-emerald-400 bg-background">
          {lines.length === 0 ? (
            <span className="text-muted-foreground">Waiting for output...</span>
          ) : (
            lines.map((line) => (
              <div key={line.id} className="whitespace-pre-wrap leading-5">
                {line.text}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
