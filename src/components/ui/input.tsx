import * as React from "react";
import { Square } from "lucide-react";

import { cn } from "@/lib/utils";

export interface InputProps extends React.ComponentProps<"input"> {
  isGenerating?: boolean;
  onStop?: () => void;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, isGenerating, onStop, ...props }, ref) => {
    return (
      <div className="relative flex w-full items-center">
        <input
          type={type}
          className={cn(
            "flex h-10 w-full rounded-md border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-3 py-2 text-base text-[var(--ui-input-text)] ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[var(--ui-input-text)] placeholder:text-[var(--ui-btn-ghost-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-input-ring)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm transition-colors",
            isGenerating && "pr-10",
            className,
          )}
          ref={ref}
          {...props}
        />
        {isGenerating && onStop && (
          <button
            type="button"
            onClick={onStop}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            title="Stop generating"
          >
            <Square className="h-4 w-4 fill-current" />
          </button>
        )}
      </div>
    );
  },
);
Input.displayName = "Input";

export { Input };
