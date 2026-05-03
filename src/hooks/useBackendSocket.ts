import { useState, useEffect, useRef, useCallback } from "react";
import { io, Socket } from "socket.io-client";

interface TerminalLine {
  id: number;
  text: string;
  timestamp: number;
}

export function useBackendSocket(apiBase?: string, projectId?: string) {
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([]);
  const [connected, setConnected] = useState(false);
  const [previewReloadKey, setPreviewReloadKey] = useState(0);
  const socketRef = useRef<Socket | null>(null);
  const lineIdRef = useRef(0);

  useEffect(() => {
    if (!apiBase) return;

    const url = apiBase.replace(/\/$/, "");
    console.log(`[Socket.IO] Connecting to ${url} (path: /ws)…`);

    const socket = io(url, {
      path: "/ws",
      transports: ["websocket"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log(`[Socket.IO] ✅ Connected (id=${socket.id})`);
      setConnected(true);
    });

    socket.on("disconnect", (reason) => {
      console.warn(`[Socket.IO] ❌ Disconnected (reason=${reason})`);
      setConnected(false);
    });

    socket.on("connect_error", (err) => {
      console.error(`[Socket.IO] Connection error:`, err.message);
    });

    socket.on("terminal", (content: string) => {
      setTerminalLines((prev) => [
        ...prev,
        { id: lineIdRef.current++, text: content, timestamp: Date.now() },
      ]);
    });

    socket.on("reload_preview", () => {
      console.log("[Socket.IO] 🔄 reload_preview received");
      setPreviewReloadKey((k) => k + 1);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [apiBase]);

  // Join the specific project room so broadcasts sync across devices
  useEffect(() => {
    if (connected && socketRef.current && projectId) {
      console.log(`[Socket.IO] Joining project room: ${projectId}`);
      socketRef.current.emit("join_project", { projectId });
    }
  }, [connected, projectId]);

  const sendMessage = useCallback((data: unknown) => {
    socketRef.current?.emit("message", data);
  }, []);

  return { terminalLines, connected, sendMessage, previewReloadKey };
}
