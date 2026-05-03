import { useState, useEffect, useCallback } from "react";
import { useApiConfig } from "@/lib/api-config";

export interface CoopUser {
  id: string;
  email: string;
  name: string;
}

export interface CoopGroup {
  id: string;
  name: string;
  members: { id: string; name: string; status?: string }[];
}

export interface CoopChat {
  id: string;
  name: string;
  last_message?: string;
  updated_at?: string;
  unread?: number;
  member_count?: number;
}

export interface CoopMessage {
  id: string;
  user_id: string;
  user_name: string;
  content: string;
  created_at: string;
  is_ai?: boolean;
}

interface UseCoopReturn {
  user: CoopUser | null;
  groups: CoopGroup[];
  soloChats: CoopChat[];
  groupChats: CoopChat[];
  messages: CoopMessage[];
  loading: boolean;
  messagesLoading: boolean;
  activeChat: CoopChat | null;
  selectChat: (chat: CoopChat) => void;
  sendMessage: (content: string, files?: File[]) => Promise<void>;
  convertToBuilder: () => Promise<{ summary: string; projectId?: string } | null>;
}

export function useCoop(): UseCoopReturn {
  const { apiBase } = useApiConfig();
  const [user, setUser] = useState<CoopUser | null>(null);
  const [groups, setGroups] = useState<CoopGroup[]>([]);
  const [soloChats, setSoloChats] = useState<CoopChat[]>([]);
  const [groupChats, setGroupChats] = useState<CoopChat[]>([]);
  const [messages, setMessages] = useState<CoopMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [activeChat, setActiveChat] = useState<CoopChat | null>(null);

  const fetchJson = useCallback(async (path: string) => {
    try {
      const res = await fetch(`${apiBase}${path}`, { credentials: "include" });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }, [apiBase]);

  // Fetch user info + chat lists on mount
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const [meData, soloData, groupData] = await Promise.all([
        fetchJson("/coop/me"),
        fetchJson("/coop/chats/solo"),
        fetchJson("/coop/chats/group"),
      ]);
      if (cancelled) return;
      if (meData) {
        setUser(meData.user || null);
        setGroups(meData.groups || []);
      }
      setSoloChats(Array.isArray(soloData) ? soloData : []);
      setGroupChats(Array.isArray(groupData) ? groupData : []);
      setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [fetchJson]);

  // Fetch messages when active chat changes
  useEffect(() => {
    if (!activeChat) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setMessagesLoading(true);
      const data = await fetchJson(`/coop/chats/${activeChat.id}/messages`);
      if (cancelled) return;
      setMessages(Array.isArray(data) ? data : []);
      setMessagesLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [activeChat, fetchJson]);

  const selectChat = useCallback((chat: CoopChat) => {
    setActiveChat(chat);
  }, []);

  const sendMessage = useCallback(async (content: string, files?: File[]) => {
    let chat = activeChat;

    // If no chat selected, create chat + send first message in one call
    if (!chat) {
      try {
        const hasFiles = files && files.length > 0;
        let fetchOptions: RequestInit;

        if (hasFiles) {
          const fd = new FormData();
          fd.append("content", content);
          fd.append("chat_name", content.slice(0, 40));
          fd.append("type", "solo");
          for (const f of files) {
            fd.append("files", f, f.name);
          }
          fetchOptions = { method: "POST", credentials: "include", body: fd };
        } else {
          fetchOptions = {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ content, chat_name: content.slice(0, 40), type: "solo" }),
          };
        }

        console.log("[Coop] Creating new chat, sending to /coop/chats/new:", { content, chat_name: content.slice(0, 40), type: "solo", hasFiles });
        const res = await fetch(`${apiBase}/coop/chats/new`, fetchOptions);
        if (!res.ok) {
          console.error("[Coop] Failed to create chat, status:", res.status);
          return;
        }
        const data = await res.json();
        console.log("[Coop] New chat created, response:", data);

        const newChat: CoopChat = { id: data.chat?.id || data.chat_id, name: data.chat?.name || data.chat_name || content.slice(0, 40) };
        console.log("[Coop] Setting activeChat to:", newChat);
        setSoloChats((prev) => [newChat, ...prev]);
        setActiveChat(newChat);

        setMessages([{
          id: data.message?.id || Date.now().toString(),
          user_id: data.message?.user_id || user?.id || "",
          user_name: data.message?.user_name || user?.name || "You",
          content,
          created_at: data.message?.created_at || new Date().toISOString(),
        }]);
        return; // skip the regular send below
      } catch (e) {
        console.error("Failed to create chat:", e);
        return;
      }
    }

    console.log("[Coop] Sending message to existing chat:", { chatId: chat.id, content, hasFiles: files && files.length > 0 });
    try {
      const hasFiles = files && files.length > 0;
      let fetchOptions: RequestInit;

      if (hasFiles) {
        const fd = new FormData();
        fd.append("content", content);
        for (const f of files) {
          fd.append("files", f, f.name);
        }
        fetchOptions = {
          method: "POST",
          credentials: "include",
          body: fd,
        };
      } else {
        fetchOptions = {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ content }),
        };
      }

      const res = await fetch(`${apiBase}/coop/chats/${chat.id}/messages`, fetchOptions);
      console.log("[Coop] Send message response status:", res.status);
      if (res.ok) {
        const sent = await res.json();
        console.log("[Coop] Message sent, response:", sent);
        setMessages((prev) => [...prev, {
          id: sent.id || Date.now().toString(),
          user_id: user?.id || "",
          user_name: user?.name || "You",
          content,
          created_at: sent.created_at || new Date().toISOString(),
        }]);
      }
    } catch (e) {
      console.error("[Coop] Failed to send message:", e);
    }
  }, [activeChat, apiBase, user]);

  const convertToBuilder = useCallback(async () => {
    if (!activeChat || messages.length === 0) return null;

    // Gather members from the active group (if any)
    const activeGroup = groups.find((g) => g.id === activeChat.id);
    const members = activeGroup
      ? activeGroup.members.map((m) => ({ id: m.id, name: m.name }))
      : user
        ? [{ id: user.id, name: user.name }]
        : [];

    const payload = {
      chat_id: activeChat.id,
      chat_name: activeChat.name,
      members,
      messages: messages.map((m) => ({
        id: m.id,
        user_id: m.user_id,
        user_name: m.user_name,
        content: m.content,
        is_ai: m.is_ai || false,
        created_at: m.created_at,
      })),
    };

    try {
      const res = await fetch(`${apiBase}/coop/chats/${activeChat.id}/convert-to-builder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        console.error("[Coop] Convert to builder failed:", res.status);
        return null;
      }
      return await res.json();
    } catch (e) {
      console.error("[Coop] Convert to builder error:", e);
      return null;
    }
  }, [activeChat, messages, groups, user, apiBase]);

  return { user, groups, soloChats, groupChats, messages, loading, messagesLoading, activeChat, selectChat, sendMessage, convertToBuilder };
}
