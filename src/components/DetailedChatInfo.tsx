import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { History, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatMessage } from "@/components/BuilderChat";

interface DetailedChatInfoProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  renderMessageContent: (msg: ChatMessage, isDetailed?: boolean) => React.ReactNode;
}

export function DetailedChatInfo({
  isOpen,
  onClose,
  messages,
  renderMessageContent,
}: DetailedChatInfoProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-12 bg-background/80 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="w-full max-w-4xl h-full flex flex-col bg-card border border-border shadow-2xl rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2.5">
                <History className="w-5 h-5 text-primary" />
                <h2 className="text-base font-semibold text-foreground">
                  Chat History
                </h2>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary"
                onClick={onClose}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
              {messages
                .filter((msg) => msg.content)
                .map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex w-full ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`rounded-2xl px-5 py-3.5 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? msg.mode === "code"
                            ? "bg-[var(--code-bubble-bg)] text-white rounded-br-sm ml-auto max-w-[85%]"
                            : "bg-[var(--chat-bubble-bg)] text-white rounded-br-sm ml-auto max-w-[85%]"
                          : msg.isFinalAnswer
                            ? "bg-[var(--assistant-final-bg)] border border-[var(--assistant-final-border)] text-secondary-foreground rounded-bl-sm w-[90%]"
                            : "bg-secondary text-secondary-foreground rounded-bl-sm w-[90%]"
                      }`}
                    >
                  {renderMessageContent(msg, true)}
                    </div>
                  </div>
                ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
