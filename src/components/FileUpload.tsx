import { useState, useRef, useCallback } from "react";
import { Paperclip, Image, Film, X, FileText, Loader2 } from "lucide-react";

export interface UploadedFile {
  file: File;
  preview?: string; // data URL for images/videos
  id: string;
}

interface FileUploadProps {
  files: UploadedFile[];
  onChange: (files: UploadedFile[]) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  accept?: string;
  className?: string;
}

const ACCEPT_ALL = "image/*,video/*,.pdf,.doc,.docx,.txt,.md,.csv,.json,.xml,.zip,.py,.js,.ts,.tsx,.jsx,.html,.css";

const getFileIcon = (file: File) => {
  if (file.type.startsWith("image/")) return <Image className="w-3.5 h-3.5" />;
  if (file.type.startsWith("video/")) return <Film className="w-3.5 h-3.5" />;
  return <FileText className="w-3.5 h-3.5" />;
};

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
};

export function FileUploadButton({
  onFilesSelected,
  accept = ACCEPT_ALL,
  multiple = true,
  variant = "attach",
}: {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  variant?: "attach" | "image";
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => inputRef.current?.click();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files;
    if (selected && selected.length > 0) {
      onFilesSelected(Array.from(selected));
    }
    // Reset so same file can be selected again
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="w-7 h-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
        title={variant === "image" ? "Add image" : "Attach file"}
      >
        {variant === "image" ? <Image className="w-3.5 h-3.5" /> : <Paperclip className="w-3.5 h-3.5" />}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={variant === "image" ? "image/*" : accept}
        multiple={multiple}
        onChange={handleChange}
        className="hidden"
      />
    </>
  );
}

export function FilePreviewBar({
  files,
  onRemove,
}: {
  files: UploadedFile[];
  onRemove: (id: string) => void;
}) {
  if (files.length === 0) return null;

  return (
    <div className="flex gap-2 px-3 pt-2 pb-1 overflow-x-auto">
      {files.map((f) => (
        <div
          key={f.id}
          className="relative group flex-shrink-0 rounded-md border border-border bg-secondary/30 overflow-hidden"
        >
          {f.preview && f.file.type.startsWith("image/") ? (
            <img src={f.preview} alt={f.file.name} className="w-16 h-16 object-cover" />
          ) : f.preview && f.file.type.startsWith("video/") ? (
            <video src={f.preview} className="w-16 h-16 object-cover" muted />
          ) : (
            <div className="w-16 h-16 flex flex-col items-center justify-center gap-1 p-1">
              {getFileIcon(f.file)}
              <span className="text-[8px] text-muted-foreground truncate w-full text-center">
                {f.file.name.length > 10 ? f.file.name.slice(0, 8) + "…" : f.file.name}
              </span>
            </div>
          )}
          <span className="absolute bottom-0 left-0 right-0 bg-background/80 text-[7px] text-muted-foreground text-center truncate px-0.5">
            {formatSize(f.file.size)}
          </span>
          <button
            type="button"
            onClick={() => onRemove(f.id)}
            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

/** Helper: create UploadedFile objects with previews from raw File objects */
export function createUploadedFiles(files: File[], maxSizeMB = 20): Promise<UploadedFile[]> {
  return Promise.all(
    files
      .filter((f) => f.size <= maxSizeMB * 1024 * 1024)
      .map(
        (file) =>
          new Promise<UploadedFile>((resolve) => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            if (file.type.startsWith("image/") || file.type.startsWith("video/")) {
              const reader = new FileReader();
              reader.onload = () => resolve({ file, preview: reader.result as string, id });
              reader.onerror = () => resolve({ file, id });
              reader.readAsDataURL(file);
            } else {
              resolve({ file, id });
            }
          })
      )
  );
}

/**
 * Build a FormData object for sending files + message to the backend.
 * 
 * Usage:
 *   const formData = buildUploadFormData(files, { userMessage: "hello", projectId: "abc" });
 *   fetch(`${apiBase}/web/`, { method: "POST", body: formData });
 */
export function buildUploadFormData(
  files: UploadedFile[],
  fields: Record<string, string | undefined>
): FormData {
  const fd = new FormData();
  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined) fd.append(key, val);
  }
  for (const f of files) {
    fd.append("files", f.file, f.file.name);
  }
  return fd;
}
