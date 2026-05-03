import { createContext, useContext, useEffect, useState } from "react"

type Theme = "dark" | "light" | "system"

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

type ThemeProviderState = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const initialState: ThemeProviderState = {
  theme: "dark",
  setTheme: () => null,
}

const ThemeProviderContext = createContext<ThemeProviderState>(initialState)

export function ThemeProvider({
  children,
  defaultTheme = "dark",
  storageKey = "cobuild_theme",
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(storageKey) as Theme) || defaultTheme
  )

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove("light", "dark")

    const applyTheme = (isDark: boolean) => {
      if (isDark) {
        root.classList.add("dark")
        root.style.setProperty("color-scheme", "dark")
        root.style.setProperty("--background", "240 10% 3.9%") // Deep dark background
        root.style.setProperty("--foreground", "0 0% 98%") // Light text

        // BuilderChat Dark Mode Colors
        root.style.setProperty("--chat-container-bg", "rgba(59, 130, 246, 0.03)")
        root.style.setProperty("--code-container-bg", "rgba(16, 185, 129, 0.03)")
        root.style.setProperty("--chat-bubble-bg", "#2563eb")
        root.style.setProperty("--code-bubble-bg", "#059669")
        root.style.setProperty("--chat-icon", "#3b82f6")
        root.style.setProperty("--code-icon", "#10b981")
        root.style.setProperty("--assistant-final-bg", "rgba(16, 185, 129, 0.1)")
        root.style.setProperty("--assistant-final-border", "rgba(16, 185, 129, 0.2)")
        root.style.setProperty("--chat-input-border", "rgba(59, 130, 246, 0.5)")
        root.style.setProperty("--code-input-border", "rgba(16, 185, 129, 0.5)")
        root.style.setProperty("--chat-helper-text", "#60a5fa")
        root.style.setProperty("--code-helper-text", "#34d399")

        // BuilderChat System & Header Dark Mode Colors
        root.style.setProperty("--chat-header-btn", "#a1a1aa")
        root.style.setProperty("--chat-header-btn-hover", "#ffffff")
        root.style.setProperty("--chat-header-btn-bg-hover", "rgba(255, 255, 255, 0.1)")
        root.style.setProperty("--chat-token-bg", "rgba(6, 182, 212, 0.1)")
        root.style.setProperty("--chat-token-border", "rgba(6, 182, 212, 0.2)")
        root.style.setProperty("--chat-token-text", "#22d3ee")
        root.style.setProperty("--chat-send-bg", "rgba(6, 182, 212, 0.2)")
        root.style.setProperty("--chat-send-icon", "#22d3ee")
        root.style.setProperty("--chat-send-hover", "rgba(6, 182, 212, 0.3)")
        root.style.setProperty("--chat-send-shadow", "0 0 10px rgba(6, 182, 212, 0.3)")

        // WebBuilder Toolbar Dark Mode Colors
        root.style.setProperty("--toolbar-bg", "rgba(24, 24, 27, 0.8)")
        root.style.setProperty("--toolbar-border", "rgba(63, 63, 70, 0.5)")
        root.style.setProperty("--toolbar-element-bg", "rgba(63, 63, 70, 0.3)")
        root.style.setProperty("--toolbar-active-bg", "rgba(63, 63, 70, 0.8)")
        root.style.setProperty("--toolbar-text", "#e4e4e7")
        root.style.setProperty("--toolbar-icon", "#a1a1aa")
        root.style.setProperty("--toolbar-icon-hover", "#ffffff")

        // Global UI Elements Dark Mode Colors
        root.style.setProperty("--ui-input-bg", "rgba(24, 24, 27, 0.5)")
        root.style.setProperty("--ui-input-border", "rgba(63, 63, 70, 0.5)")
        root.style.setProperty("--ui-input-text", "#e4e4e7")
        root.style.setProperty("--ui-input-ring", "rgba(6, 182, 212, 0.5)")
        root.style.setProperty("--ui-popover-bg", "#18181b")

        root.style.setProperty("--ui-btn-primary-bg", "#2563eb")
        root.style.setProperty("--ui-btn-primary-text", "#ffffff")
        root.style.setProperty("--ui-btn-primary-hover", "#1d4ed8")

        root.style.setProperty("--ui-btn-secondary-bg", "rgba(63, 63, 70, 0.3)")
        root.style.setProperty("--ui-btn-secondary-text", "#e4e4e7")
        root.style.setProperty("--ui-btn-secondary-hover", "rgba(63, 63, 70, 0.6)")

        root.style.setProperty("--ui-btn-ghost-text", "#a1a1aa")
        root.style.setProperty("--ui-btn-ghost-hover-bg", "rgba(255, 255, 255, 0.1)")
        root.style.setProperty("--ui-btn-ghost-hover-text", "#ffffff")

        root.style.setProperty("--ui-btn-destructive-bg", "rgba(220, 38, 38, 0.1)")
        root.style.setProperty("--ui-btn-destructive-text", "#ef4444")
        root.style.setProperty("--ui-btn-destructive-hover-bg", "rgba(220, 38, 38, 0.2)")
      } else {
        root.classList.add("light")
        root.style.setProperty("color-scheme", "light")
        root.style.setProperty("--background", "0 0% 100%") // Pure white background
        root.style.setProperty("--foreground", "240 10% 3.9%") // Dark text

        // BuilderChat Light Mode Colors
        root.style.setProperty("--chat-container-bg", "#ffffff")
        root.style.setProperty("--code-container-bg", "#ffffff")
        root.style.setProperty("--chat-bubble-bg", "#2563eb")
        root.style.setProperty("--code-bubble-bg", "#059669")
        root.style.setProperty("--chat-icon", "#3b82f6")
        root.style.setProperty("--code-icon", "#10b981")
        root.style.setProperty("--assistant-final-bg", "rgba(16, 185, 129, 0.1)")
        root.style.setProperty("--assistant-final-border", "rgba(16, 185, 129, 0.2)")
        root.style.setProperty("--chat-input-border", "rgba(59, 130, 246, 0.5)")
        root.style.setProperty("--code-input-border", "rgba(16, 185, 129, 0.5)")
        root.style.setProperty("--chat-helper-text", "#2563eb")
        root.style.setProperty("--code-helper-text", "#059669")

        // BuilderChat System & Header Light Mode Colors
        root.style.setProperty("--chat-header-btn", "#71717a")
        root.style.setProperty("--chat-header-btn-hover", "#18181b")
        root.style.setProperty("--chat-header-btn-bg-hover", "rgba(0, 0, 0, 0.05)")
        root.style.setProperty("--chat-token-bg", "rgba(6, 182, 212, 0.1)")
        root.style.setProperty("--chat-token-border", "rgba(6, 182, 212, 0.2)")
        root.style.setProperty("--chat-token-text", "#0891b2")
        root.style.setProperty("--chat-send-bg", "rgba(6, 182, 212, 0.1)")
        root.style.setProperty("--chat-send-icon", "#0891b2")
        root.style.setProperty("--chat-send-hover", "rgba(6, 182, 212, 0.2)")
        root.style.setProperty("--chat-send-shadow", "0 0 8px rgba(6, 182, 212, 0.2)")

        // WebBuilder Toolbar Light Mode Colors
        root.style.setProperty("--toolbar-bg", "rgba(255, 255, 255, 0.8)")
        root.style.setProperty("--toolbar-border", "rgba(228, 228, 231, 0.8)")
        root.style.setProperty("--toolbar-element-bg", "rgba(244, 244, 245, 0.8)")
        root.style.setProperty("--toolbar-active-bg", "#ffffff")
        root.style.setProperty("--toolbar-text", "#27272a")
        root.style.setProperty("--toolbar-icon", "#71717a")
        root.style.setProperty("--toolbar-icon-hover", "#18181b")

        // Global UI Elements Light Mode Colors
        root.style.setProperty("--ui-input-bg", "#ffffff")
        root.style.setProperty("--ui-input-border", "rgba(228, 228, 231, 0.8)")
        root.style.setProperty("--ui-input-text", "#27272a")
        root.style.setProperty("--ui-input-ring", "rgba(6, 182, 212, 0.4)")
        root.style.setProperty("--ui-popover-bg", "#ffffff")

        root.style.setProperty("--ui-btn-primary-bg", "#2563eb")
        root.style.setProperty("--ui-btn-primary-text", "#ffffff")
        root.style.setProperty("--ui-btn-primary-hover", "#1d4ed8")

        root.style.setProperty("--ui-btn-secondary-bg", "rgba(244, 244, 245, 0.8)")
        root.style.setProperty("--ui-btn-secondary-text", "#27272a")
        root.style.setProperty("--ui-btn-secondary-hover", "rgba(228, 228, 231, 0.8)")

        root.style.setProperty("--ui-btn-ghost-text", "#71717a")
        root.style.setProperty("--ui-btn-ghost-hover-bg", "rgba(0, 0, 0, 0.05)")
        root.style.setProperty("--ui-btn-ghost-hover-text", "#18181b")

        root.style.setProperty("--ui-btn-destructive-bg", "rgba(220, 38, 38, 0.1)")
        root.style.setProperty("--ui-btn-destructive-text", "#dc2626")
        root.style.setProperty("--ui-btn-destructive-hover-bg", "rgba(220, 38, 38, 0.2)")
      }
    }

    if (theme === "system") {
      applyTheme(window.matchMedia("(prefers-color-scheme: dark)").matches)
      return
    }
    applyTheme(theme === "dark")
  }, [theme])

  return (
    <ThemeProviderContext.Provider {...props} value={{ theme, setTheme: (theme: Theme) => { localStorage.setItem(storageKey, theme); setTheme(theme) } }}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext)
  if (context === undefined) throw new Error("useTheme must be used within a ThemeProvider")
  return context
}