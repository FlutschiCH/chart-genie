import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Square, ListPlus, Send, MousePointerClick, Plus, Image as ImageIcon, Paperclip, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import VoiceInput from "@/components/VoiceInput";
import {
  FilePreviewBar,
  UploadedFile,
  createUploadedFiles,
} from "@/components/FileUpload";
import { Mode } from "@/components/ChatBuilder";

interface ChatInputProps {
  projectId?: string;
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  mode: Mode;
  setMode: (mode: Mode) => void;
  attachedFiles: UploadedFile[];
  setAttachedFiles: React.Dispatch<React.SetStateAction<UploadedFile[]>>;
  isVoiceRecording: boolean;
  setIsVoiceRecording: (val: boolean) => void;
  voiceInputRef: React.RefObject<{ stopRecording: () => void }>;
  isVisualEdit: boolean;
  toggleVisualEdit: () => void;
  isStreaming: boolean;
  onStop: () => void;
  messageQueue: { text: string; mode: Mode }[];
  setMessageQueue: React.Dispatch<React.SetStateAction<{ text: string; mode: Mode }[]>>;
  textareaRef: React.RefObject<HTMLTextAreaElement>;
  sendMessage: () => void;
  handlePaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  projectId,
  input,
  setInput,
  mode,
  setMode,
  attachedFiles,
  setAttachedFiles,
  isVoiceRecording,
  setIsVoiceRecording,
  voiceInputRef,
  isVisualEdit,
  toggleVisualEdit,
  isStreaming,
  onStop,
  messageQueue,
  setMessageQueue,
  textareaRef,
  sendMessage,
  handlePaste,
}) => {
  return (
    <div className="p-3 flex flex-col gap-2 relative min-w-0 border border-black/20 dark:border-white/20 rounded-xl">
      <AnimatePresence>
        {messageQueue.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-full left-3 right-3 mb-2 bg-[var(--ui-input-bg)] backdrop-blur-md shadow-lg border border-[var(--ui-input-border)] rounded-lg p-2.5 flex items-center justify-between z-10 transition-colors"
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-6 h-6 rounded-md bg-primary/20 flex items-center justify-center shrink-0 border border-primary/20">
                <span className="text-[11px] font-bold text-primary">
                  {messageQueue.length}
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] font-bold text-[var(--ui-btn-ghost-text)] uppercase tracking-wider transition-colors">
                  Up Next
                </span>
                <span className="text-xs text-[var(--ui-input-text)] truncate transition-colors">
                  {messageQueue[0].text}
                </span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-[11px] text-[var(--ui-btn-destructive-text)] hover:text-[var(--ui-btn-destructive-text)] hover:bg-[var(--ui-btn-destructive-hover-bg)] px-2.5 shrink-0 transition-colors"
              onClick={() => setMessageQueue([])}
            >
              Clear Queue
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
      <div
        className="rounded-lg bg-transparent transition-colors"
      >
        <div className="p-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPaste={handlePaste}
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={
              !projectId
                ? "Select a project first..."
                : mode === "chat"
                  ? "What do you want to build?"
                  : "Describe the code you need..."
            }
            className="w-full bg-transparent text-xs text-[var(--ui-input-text)] placeholder-[var(--ui-btn-ghost-text)] outline-none resize-none min-h-[32px] max-h-[120px] leading-relaxed transition-colors"
            rows={1}
            disabled={!projectId}
          />
        </div>
        <FilePreviewBar
          files={attachedFiles}
          onRemove={(id) =>
            setAttachedFiles((prev) => prev.filter((f) => f.id !== id))
          }
        />
        <div className="flex items-center justify-between px-2 pb-2">
          <div className="flex items-center gap-0.5">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-7 h-7 text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-secondary-hover)] transition-colors"
                  title="Add attachments"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-40 p-1.5 shadow-lg border-[var(--ui-input-border)] bg-[var(--ui-popover-bg)]"
                align="start"
                sideOffset={8}
              >
                <div className="flex flex-col gap-0.5">
                  <label className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-[var(--ui-btn-secondary-hover)] cursor-pointer text-sm text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-input-text)] transition-colors">
                    <ImageIcon className="w-4 h-4" />
                    <span>Pictures</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        if (e.target.files?.length) {
                          const uploaded = await createUploadedFiles(Array.from(e.target.files));
                          setAttachedFiles((prev) => [...prev, ...uploaded]);
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <label className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-[var(--ui-btn-secondary-hover)] cursor-pointer text-sm text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-input-text)] transition-colors">
                    <Paperclip className="w-4 h-4" />
                    <span>Files</span>
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        if (e.target.files?.length) {
                          const uploaded = await createUploadedFiles(Array.from(e.target.files));
                          setAttachedFiles((prev) => [...prev, ...uploaded]);
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex items-center justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleVisualEdit}
              className={`h-7 px-2 text-[11px] gap-1.5 transition-colors ${
                isVisualEdit
                  ? "bg-[var(--ui-btn-primary-bg)]/20 text-[var(--ui-btn-primary-bg)] border border-[var(--ui-btn-primary-bg)]/30 shadow-sm"
                  : "text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-ghost-hover-bg)]"
              }`}
              title="Select elements in preview to edit"
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isVisualEdit ? "Select Element" : "Visual Edit"}</span>
            </Button>
          </div>

          {isVoiceRecording ? (
            <Button
              size="icon"
              type="button"
              className="w-7 h-7 bg-[var(--ui-btn-destructive-bg)] text-[var(--ui-btn-destructive-text)] hover:bg-[var(--ui-btn-destructive-hover-bg)] relative transition-colors"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => voiceInputRef.current?.stopRecording()}
              title="Stop recording"
            >
              <span className="absolute inset-0 rounded-md border-2 border-[var(--ui-btn-destructive-text)] animate-ping opacity-50" />
              <Square className="w-3 h-3 fill-current" />
            </Button>
          ) : (
            <div className="flex items-center gap-1">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    className="h-7 px-2 text-[11px] gap-1 text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-secondary-hover)] transition-colors"
                    title={
                      mode === "chat"
                        ? "Plan Mode: Ask questions or brainstorm ideas. The AI will not make changes to your project in this mode."
                        : "Code Mode: Tell the AI what to build or change. The AI will directly edit your project's code to make it happen."
                    }
                  >
                    <span className="font-medium">{mode === "chat" ? "Plan" : "Code"}</span>
                    <ChevronDown className="w-3 h-3 opacity-50 ml-0.5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-28 p-1 shadow-lg border-[var(--ui-input-border)] bg-[var(--ui-popover-bg)]"
                  align="center"
                  sideOffset={8}
                >
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => setMode("code")}
                      className={`flex items-center gap-2 px-2 py-1.5 text-xs rounded-md transition-colors ${
                        mode === "code"
                          ? "bg-[var(--ui-btn-ghost-hover-bg)] text-[var(--ui-btn-primary-bg)] font-medium"
                          : "text-[var(--ui-btn-ghost-text)] hover:bg-[var(--ui-btn-secondary-hover)] hover:text-[var(--ui-input-text)]"
                      }`}
                    >
                      <span>Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("chat")}
                      className={`flex items-center gap-2 px-2 py-1.5 text-xs rounded-md transition-colors ${
                        mode === "chat"
                          ? "bg-[var(--ui-btn-ghost-hover-bg)] text-[var(--ui-btn-primary-bg)] font-medium"
                          : "text-[var(--ui-btn-ghost-text)] hover:bg-[var(--ui-btn-secondary-hover)] hover:text-[var(--ui-input-text)]"
                      }`}
                    >
                      <span>Plan</span>
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
              <VoiceInput
                ref={voiceInputRef}
                onStateChange={setIsVoiceRecording}
                onTranscript={(text) => setInput((prev) => prev + text)}
              />
              {isStreaming && (
                <Button
                  size="icon"
                  type="button"
                  className="w-7 h-7 bg-transparent text-[var(--ui-btn-ghost-text)] hover:text-[var(--ui-btn-ghost-hover-text)] hover:bg-[var(--ui-btn-secondary-hover)] transition-colors"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (input.trim()) {
                      setMessageQueue((prev) => [
                        ...prev,
                        { text: input.trim(), mode },
                      ]);
                      setInput("");
                      setAttachedFiles([]);
                    }
                  }}
                  disabled={!input.trim()}
                  title="Add to queue"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                </Button>
              )}
              {isStreaming ? (
                <Button
                  size="icon"
                  type="button"
                  className="w-7 h-7 bg-[var(--ui-btn-destructive-bg)] text-[var(--ui-btn-destructive-text)] hover:bg-[var(--ui-btn-destructive-hover-bg)] hover:text-[var(--ui-btn-destructive-text)] transition-colors"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onStop}
                  title="Stop generation"
                >
                  <Square className="w-3 h-3 fill-current" />
                </Button>
              ) : (
                <Button
                  size="icon"
                  type="button"
                  className="w-7 h-7 bg-[var(--chat-send-bg)] text-[var(--chat-send-icon)] hover:bg-[var(--chat-send-hover)] shadow-[var(--chat-send-shadow)] transition-all"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => sendMessage()}
                  disabled={
                    (!input.trim() && attachedFiles.length === 0) ||
                    !projectId
                  }
                  title="Send message"
                >
                  <Send className="w-3 h-3" />
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};