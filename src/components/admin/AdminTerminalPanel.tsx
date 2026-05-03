import React, { useEffect, useRef } from "react";
import { Terminal } from "xterm";
import { FitAddon } from "@xterm/addon-fit";
import { useApiConfig } from "@/lib/api-config";
import "xterm/css/xterm.css";

const AdminTerminalPanel = () => {
  const { apiBase } = useApiConfig();
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);

  useEffect(() => {
    if (!terminalRef.current) return;

    // Initialize xterm.js
    const term = new Terminal({
      cursorBlink: false,
      disableStdin: true,
      theme: { background: "#000000", foreground: "#ffffff" },
      fontFamily: 'Consolas, "Courier New", monospace',
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();
    xtermRef.current = term;

    // Connect using Server-Sent Events (SSE)
    const eventSource = new EventSource(`${apiBase}/api/terminal/stream`, {
      withCredentials: true,
    });

    eventSource.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        term.write(msg.data);
      } catch (e) {
        term.write(event.data);
      }
    };

    eventSource.onerror = () => {
      term.write("\r\n[SSE Connection Error or Disconnected]\r\n");
      eventSource.close();
    };

    const handleResize = () => fitAddon.fit();
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      eventSource.close();
      term.dispose();
    };
  }, [apiBase]);

  return (
    <div className="flex-1 flex flex-col p-6 bg-secondary/30">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold">Terminal Stream</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Live interactive shell connected to the backend host.
          </p>
        </div>
      </div>
      <div
        ref={terminalRef}
        className="flex-1 bg-black rounded-md overflow-hidden p-2 border border-border shadow-sm"
      />
    </div>
  );
};

export default AdminTerminalPanel;
