import { useState, useEffect } from "react";
import {
  Save,
  RefreshCw,
  AlertCircle,
  Plus,
  Trash2,
  Palette,
  Type,
  BoxSelect,
  Sparkles,
  Layout,
  MousePointer2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApiConfig } from "@/lib/api-config";

type DesignItem = {
  id: string;
  [key: string]: any;
};

type DesignData = {
  design_systems: DesignItem[];
  menu_layouts: DesignItem[];
  landing_page_styles: DesignItem[];
};

const AdminDesignPanel = () => {
  const { apiBase } = useApiConfig();
  const [data, setData] = useState<DesignData>({
    design_systems: [],
    menu_layouts: [],
    landing_page_styles: [],
  });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] =
    useState<keyof DesignData>("design_systems");

  // Selection state
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Preview state (for applying design systems to layouts)
  const [previewDesignId, setPreviewDesignId] = useState<string>("");

  // Editor state
  const [jsonInput, setJsonInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    // When tab changes, select the first item if available
    const list = data[activeTab];
    if (list.length > 0) {
      // If current selection doesn't exist in new tab, select first
      if (!selectedId || !list.find((i) => i.id === selectedId)) {
        setSelectedId(list[0].id);
      }
    } else {
      setSelectedId(null);
    }
  }, [activeTab, data]);

  useEffect(() => {
    // Sync JSON input when selection changes
    const list = data[activeTab];
    const item = list.find((i) => i.id === selectedId);
    if (item) {
      const { id, ...rest } = item;
      setJsonInput(JSON.stringify(rest, null, 2));
      setError(null);
    } else {
      setJsonInput("");
    }
  }, [selectedId, activeTab]); // Intentionally excluding 'data' to avoid overwriting while typing

  useEffect(() => {
    if (activeTab === "design_systems" && selectedId) {
      setPreviewDesignId(selectedId);
    }
  }, [selectedId, activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/design`);
      if (!res.ok) throw new Error("Failed to fetch design data");
      const jsonData = await res.json();
      setData(jsonData);

      // Force selection update if needed
      const currentList = jsonData[activeTab];
      if (currentList.length > 0) {
        setSelectedId(currentList[0].id);
      }

      // Set default preview design if not set
      if (!previewDesignId && jsonData.design_systems.length > 0) {
        setPreviewDesignId(jsonData.design_systems[0].id);
      }
    } catch (e) {
      console.error(e);
      setError("Failed to load design parameters.");
    } finally {
      setLoading(false);
    }
  };

  const handleJsonChange = (value: string) => {
    setJsonInput(value);
    try {
      const parsed = JSON.parse(value);

      // Update the currently selected item in data
      if (selectedId) {
        setData((prev) => {
          const list = [...prev[activeTab]];
          const index = list.findIndex((i) => i.id === selectedId);
          if (index !== -1) {
            list[index] = { id: selectedId, ...parsed };
          }
          return { ...prev, [activeTab]: list };
        });
      }
      setError(null);
    } catch (e) {
      // We don't update data if JSON is invalid, just let user type
    }
  };

  const handleIdChange = (newId: string) => {
    if (!selectedId) return;

    // Simple validation
    const cleanId = newId.replace(/\s+/g, "-");

    // Check for duplicates
    const exists = data[activeTab].some(
      (i) => i.id === cleanId && i.id !== selectedId,
    );
    if (exists) {
      setError(`ID "${cleanId}" already exists.`);
      return;
    }

    setData((prev) => {
      const list = prev[activeTab].map((item) =>
        item.id === selectedId ? { ...item, id: cleanId } : item,
      );
      return { ...prev, [activeTab]: list };
    });
    setSelectedId(cleanId);
    setError(null);
  };

  const handleAddItem = () => {
    const newId = `new-item-${Date.now()}`;
    const newItem = {
      id: newId,
      name: "New Item",
      description: "Description here...",
    };

    setData((prev) => ({
      ...prev,
      [activeTab]: [...prev[activeTab], newItem],
    }));
    setSelectedId(newId);
  };

  const handleDeleteItem = () => {
    if (!selectedId || !confirm("Are you sure you want to delete this item?"))
      return;

    const list = data[activeTab];
    const newList = list.filter((i) => i.id !== selectedId);

    setData((prev) => ({ ...prev, [activeTab]: newList }));

    if (newList.length > 0) {
      setSelectedId(newList[0].id);
    } else {
      setSelectedId(null);
    }
  };

  const handleColorChange = (tokenName: string, hex: string) => {
    if (!selectedId) return;
    try {
      const current = JSON.parse(jsonInput);
      if (!current.tokens) current.tokens = {};

      if (tokenName === "bg") {
        // Tailwind arbitrary value syntax for background
        current.tokens.bg = `bg-[${hex}]`;
      } else if (tokenName === "accent") {
        // Tailwind arbitrary value syntax for accent (used as variable)
        current.tokens.accent = `[${hex}]`;
      } else if (tokenName === "text_button") {
        current.tokens.text_button = `text-[${hex}]`;
      } else if (tokenName === "border_col") {
        current.tokens.border_col = `border-[${hex}]`;
      }

      const newJson = JSON.stringify(current, null, 2);
      setJsonInput(newJson);

      // Update data for preview immediately
      setData((prev) => {
        const list = [...prev[activeTab]];
        const index = list.findIndex((i) => i.id === selectedId);
        if (index !== -1) {
          list[index] = { id: selectedId, ...current };
        }
        return { ...prev, [activeTab]: list };
      });
    } catch (e) {
      // ignore JSON parse errors during color update
    }
  };

  const handleTokenChange = (token: string, value: string) => {
    if (!selectedId) return;
    try {
      const current = JSON.parse(jsonInput);
      if (!current.tokens) current.tokens = {};
      current.tokens[token] = value;

      const newJson = JSON.stringify(current, null, 2);
      setJsonInput(newJson);

      // Update data for preview
      setData((prev) => {
        const list = [...prev[activeTab]];
        const index = list.findIndex((i) => i.id === selectedId);
        if (index !== -1) {
          list[index] = { id: selectedId, ...current };
        }
        return { ...prev, [activeTab]: list };
      });
    } catch (e) {
      // ignore
    }
  };

  const getPickerColor = (tokenName: string) => {
    try {
      const current = JSON.parse(jsonInput);
      const token = current?.tokens?.[tokenName];
      if (!token) return "#000000";

      // Extract hex from tailwind arbitrary syntax like bg-[#123456] or [#123456]
      const match = token.match(/\[(#[0-9a-fA-F]{3,6})\]/);
      if (match) return match[1];

      return "#000000";
    } catch {
      return "#000000";
    }
  };

  const getTokenValue = (tokenName: string) => {
    try {
      const current = JSON.parse(jsonInput);
      return current?.tokens?.[tokenName] || "";
    } catch {
      return "";
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLSelectElement>) => {
    const list = data[activeTab];
    if (!list.length) return;

    const currentIndex = list.findIndex((item) => item.id === selectedId);
    if (currentIndex === -1) return;

    if (e.deltaY > 0) {
      const nextIndex = Math.min(list.length - 1, currentIndex + 1);
      setSelectedId(list[nextIndex].id);
    } else {
      const prevIndex = Math.max(0, currentIndex - 1);
      setSelectedId(list[prevIndex].id);
    }
  };

  const handleSave = async () => {
    if (error) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/design`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) throw new Error("Failed to save");

      // Reload to confirm
      await loadData();
      alert("Design parameters saved successfully!");
    } catch (e) {
      console.error(e);
      alert("Error saving design parameters.");
    } finally {
      setLoading(false);
    }
  };

  const getPreviewTokens = () => {
    const ds = data.design_systems.find((d) => d.id === previewDesignId);
    return ds?.tokens || {};
  };

  const getArbitraryColor = (cls: string) => {
    const match = cls?.match(/\[(#[0-9a-fA-F]{3,6})\]/);
    return match ? match[1] : null;
  };

  const renderMenuPreview = (item: any) => {
    const id = item.id;
    const tokens = getPreviewTokens();
    const bgStyle = getArbitraryColor(tokens.bg)
      ? { backgroundColor: getArbitraryColor(tokens.bg)! }
      : {};

    // Accent handling
    const accentHex = getArbitraryColor(tokens.accent);
    let accentClass = tokens.accent || "primary";
    if (
      !accentHex &&
      !accentClass.startsWith("bg-") &&
      !accentClass.startsWith("text-")
    ) {
      accentClass = `bg-${accentClass}`;
    }
    const accentStyle: React.CSSProperties = accentHex
      ? { backgroundColor: accentHex }
      : {};

    return (
      <div className="flex-1 flex flex-col gap-2 border-l pl-6 min-w-[400px]">
        <label className="text-xs font-medium text-muted-foreground">
          Layout Schematic
        </label>
        <div className="border rounded-md overflow-hidden flex-1 min-h-[400px] bg-secondary/10 relative p-8 flex items-center justify-center">
          <div
            className={`w-full aspect-video shadow-xl overflow-hidden border border-border relative flex transition-all duration-300 ${tokens.bg} ${tokens.radius}`}
            style={bgStyle}
          >
            {/* Top Unified */}
            {id === "top-unified" && (
              <div className="w-full h-full flex flex-col">
                <div className={`h-10 border-b ${tokens.glass} flex items-center px-3 gap-2`}>
                  <div className={`w-4 h-4 rounded ${accentClass}`} style={accentStyle}></div>
                  <div className="h-2 w-16 rounded bg-muted-foreground/20"></div>
                  <div className="flex-1"></div>
                  <div className="h-2 w-8 rounded bg-muted-foreground/20"></div>
                  <div className="w-6 h-6 rounded-full bg-muted-foreground/20"></div>
                </div>
                <div className="flex-1 p-4 bg-muted/10">
                  <div className="w-full h-full border-2 border-dashed border-muted-foreground/10 rounded flex items-center justify-center text-xs text-muted-foreground">Content Area</div>
                </div>
              </div>
            )}

            {/* Left Hybrid */}
            {id === "left-hybrid" && (
              <div className="w-full h-full flex">
                <div className={`w-12 border-r ${tokens.glass} flex flex-col items-center py-3 gap-3`}>
                  <div className={`w-6 h-6 rounded mb-2 ${accentClass}`} style={accentStyle}></div>
                  <div className="w-6 h-6 rounded bg-muted-foreground/20"></div>
                  <div className="w-6 h-6 rounded bg-muted-foreground/20"></div>
                  <div className="w-6 h-6 rounded bg-muted-foreground/20"></div>
                  <div className="flex-1"></div>
                  <div className="w-6 h-6 rounded-full bg-muted-foreground/20"></div>
                </div>
                <div className="flex-1 p-4 bg-muted/10">
                  <div className="w-full h-full border-2 border-dashed border-muted-foreground/10 rounded flex items-center justify-center text-xs text-muted-foreground">Content Area</div>
                </div>
              </div>
            )}

            {/* Dual Nav */}
            {id === "dual-nav" && (
              <div className="w-full h-full flex">
                <div className={`w-12 border-r ${tokens.glass} flex flex-col items-center py-3 gap-3`}>
                   <div className={`w-6 h-6 rounded ${accentClass}`} style={accentStyle}></div>
                   <div className="flex-1"></div>
                </div>
                <div className="flex-1 flex flex-col">
                    <div className="h-10 border-b bg-muted/10 flex items-center px-3 gap-2">
                        <div className="h-2 w-20 rounded bg-muted-foreground/20"></div>
                    </div>
                    <div className="flex-1 p-4 bg-muted/10">
                        <div className="w-full h-full border-2 border-dashed border-muted-foreground/10 rounded flex items-center justify-center text-xs text-muted-foreground">Content Area</div>
                    </div>
                </div>
              </div>
            )}

            {/* Command Center */}
            {id === "command-center" && (
              <div className="w-full h-full flex flex-col relative bg-muted/10">
                 <div className={`absolute top-8 left-1/2 -translate-x-1/2 w-1/2 h-10 ${tokens.glass} shadow-lg rounded-full border flex items-center px-4 gap-2`}>
                    <div className={`w-3 h-3 rounded-full ${accentClass}`} style={accentStyle}></div>
                    <div className="h-2 w-24 rounded bg-muted-foreground/20"></div>
                 </div>
                 <div className="flex-1 p-4 pt-24">
                    <div className="w-full h-full border-2 border-dashed border-muted-foreground/10 rounded flex items-center justify-center text-xs text-muted-foreground">Content Area</div>
                 </div>
              </div>
            )}

            {/* Split Utility */}
            {id === "split-utility" && (
              <div className="w-full h-full flex flex-col">
                <div className={`h-12 border-b ${tokens.glass} flex items-center px-4 justify-between`}>
                    <div className="flex items-center gap-2">
                        <div className={`w-5 h-5 rounded ${accentClass}`} style={accentStyle}></div>
                        <div className="h-2 w-16 rounded bg-muted-foreground/20"></div>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-20 rounded bg-muted/50"></div>
                        <div className="h-8 w-8 rounded-full bg-muted/50"></div>
                    </div>
                </div>
                <div className="flex-1 p-4 bg-muted/10">
                    <div className="w-full h-full border-2 border-dashed border-muted-foreground/10 rounded flex items-center justify-center text-xs text-muted-foreground">Content Area</div>
                </div>
              </div>
            )}

            {/* Bottom Nav */}
            {id === "bottom-nav" && (
              <div className="w-full h-full flex flex-col">
                <div className="flex-1 p-4 bg-muted/10">
                    <div className="w-full h-full border-2 border-dashed border-muted-foreground/10 rounded flex items-center justify-center text-xs text-muted-foreground">Content Area</div>
                </div>
                <div className={`h-12 border-t ${tokens.glass} flex items-center justify-around px-4`}>
                    <div className="w-6 h-6 rounded bg-muted-foreground/20"></div>
                    <div className={`w-6 h-6 rounded ${accentClass}`} style={accentStyle}></div>
                    <div className="w-6 h-6 rounded bg-muted-foreground/20"></div>
                    <div className="w-6 h-6 rounded bg-muted-foreground/20"></div>
                </div>
              </div>
            )}
            
            {!["top-unified", "left-hybrid", "dual-nav", "command-center", "split-utility", "bottom-nav"].includes(id) && (
                 <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                    Preview not available for "{id}"
                 </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderLandingPreview = (item: any) => {
    const id = item.id;
    const tokens = getPreviewTokens();
    const bgStyle = getArbitraryColor(tokens.bg)
      ? { backgroundColor: getArbitraryColor(tokens.bg)! }
      : {};

    // Accent handling
    const accentHex = getArbitraryColor(tokens.accent);
    let accentClass = tokens.accent || "primary";
    if (
      !accentHex &&
      !accentClass.startsWith("bg-") &&
      !accentClass.startsWith("text-")
    ) {
      accentClass = `bg-${accentClass}`;
    }
    const accentStyle: React.CSSProperties = accentHex
      ? { backgroundColor: accentHex }
      : {};

    return (
      <div className="flex-1 flex flex-col gap-2 border-l pl-6 min-w-[400px]">
        <label className="text-xs font-medium text-muted-foreground">
          Hero Section Preview (Schematic)
        </label>
        <div className="border rounded-md overflow-hidden flex-1 min-h-[400px] bg-secondary/10 relative p-8 flex items-center justify-center">
          <div className={`w-full aspect-video shadow-xl overflow-hidden border border-border relative flex flex-col transition-all duration-300 ${tokens.bg} ${tokens.radius}`} style={bgStyle}>
            {/* Header placeholder */}
            <div className={`h-8 border-b flex items-center px-3 justify-between ${tokens.glass}`}>
                <div className={`w-4 h-4 rounded ${accentClass}`} style={accentStyle}></div>
                <div className="flex gap-2">
                    <div className="w-8 h-2 bg-muted-foreground/20 rounded"></div>
                    <div className="w-8 h-2 bg-muted-foreground/20 rounded"></div>
                </div>
            </div>

            {/* Minimalist */}
            {id === "minimalist" && (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
                    <div className="w-3/4 h-6 bg-foreground/80 rounded"></div>
                    <div className="w-1/2 h-3 bg-muted-foreground/40 rounded"></div>
                    <div className={`w-24 h-8 rounded mt-2 ${accentClass}`} style={accentStyle}></div>
                </div>
            )}

            {/* SaaS */}
            {id === "saas" && (
                <div className="flex-1 flex items-center p-6 gap-4">
                    <div className="flex-1 flex flex-col gap-3">
                        <div className="w-full h-5 bg-foreground/80 rounded"></div>
                        <div className="w-3/4 h-5 bg-foreground/80 rounded"></div>
                        <div className="w-full h-2 bg-muted-foreground/40 rounded"></div>
                        <div className="flex gap-2 mt-2">
                            <div className={`w-20 h-7 rounded ${accentClass}`} style={accentStyle}></div>
                            <div className="w-20 h-7 bg-muted rounded"></div>
                        </div>
                    </div>
                    <div className="flex-1 h-32 bg-muted/30 rounded border border-dashed flex items-center justify-center">
                        <div className="w-8 h-8 bg-muted-foreground/20 rounded-full"></div>
                    </div>
                </div>
            )}

            {/* Portfolio */}
            {id === "portfolio" && (
                <div className="flex-1 flex p-4 gap-4">
                    <div className="w-1/3 h-full bg-muted/30 rounded border border-dashed"></div>
                    <div className="flex-1 flex flex-col justify-center gap-3">
                        <div className={`w-1/2 h-2 rounded ${accentClass}`} style={accentStyle}></div>
                        <div className="w-full h-6 bg-foreground/80 rounded"></div>
                        <div className="w-full h-2 bg-muted-foreground/40 rounded"></div>
                        <div className="w-full h-2 bg-muted-foreground/40 rounded"></div>
                    </div>
                </div>
            )}

            {/* Ecommerce */}
            {id === "ecommerce" && (
                <div className="flex-1 flex flex-col p-4 gap-4">
                    <div className="w-full h-24 bg-muted/30 rounded border border-dashed flex items-center justify-center">
                        <span className="text-[10px] text-muted-foreground">Hero Banner</span>
                    </div>
                    <div className="flex gap-2">
                        <div className="flex-1 h-16 bg-muted/20 rounded"></div>
                        <div className="flex-1 h-16 bg-muted/20 rounded"></div>
                        <div className="flex-1 h-16 bg-muted/20 rounded"></div>
                    </div>
                </div>
            )}

            {/* Blog */}
            {id === "blog" && (
                <div className="flex-1 flex p-4 gap-4">
                    <div className="flex-1 flex flex-col gap-3">
                        <div className="w-full h-32 bg-muted/30 rounded border border-dashed"></div>
                        <div className="w-3/4 h-4 bg-foreground/80 rounded"></div>
                        <div className="w-full h-2 bg-muted-foreground/40 rounded"></div>
                    </div>
                    <div className="w-1/4 flex flex-col gap-2 border-l pl-2">
                        <div className="w-full h-12 bg-muted/20 rounded"></div>
                        <div className="w-full h-12 bg-muted/20 rounded"></div>
                        <div className="w-full h-12 bg-muted/20 rounded"></div>
                    </div>
                </div>
            )}

            {/* Dashboard Preview */}
            {id === "dashboard-preview" && (
                <div className="flex-1 flex flex-col items-center pt-6 px-6 gap-4 overflow-hidden">
                    <div className="w-1/2 h-4 bg-foreground/80 rounded text-center"></div>
                    <div className="w-full flex-1 bg-background border shadow-lg rounded-t-lg mt-2 p-2 flex flex-col gap-2">
                        <div className="w-full h-4 border-b flex gap-1">
                            <div className="w-2 h-2 rounded-full bg-red-400"></div>
                            <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                            <div className="w-2 h-2 rounded-full bg-green-400"></div>
                        </div>
                        <div className="flex-1 bg-muted/10 rounded"></div>
                    </div>
                </div>
            )}

            {!["minimalist", "saas", "portfolio", "ecommerce", "blog", "dashboard-preview"].includes(id) && (
                 <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                    Preview not available for "{id}"
                 </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderPreview = () => {
    if (!selectedId) return null;

    let currentItem: any = {};
    try {
      currentItem = JSON.parse(jsonInput);
      // Inject the ID from state because it is excluded from the JSON editor
      currentItem.id = selectedId;
    } catch (e) {
      return null;
    }

    if (activeTab === "menu_layouts") {
      return renderMenuPreview(currentItem);
    }

    if (activeTab === "landing_page_styles") {
      return renderLandingPreview(currentItem);
    }

    if (activeTab !== "design_systems") return null;

    const tokens = currentItem.tokens;
    if (!tokens) return null;


    const bgStyle = getArbitraryColor(tokens.bg)
      ? { backgroundColor: getArbitraryColor(tokens.bg)! }
      : {};

    // Button Style (Accent)
    const accentHex = getArbitraryColor(tokens.accent);
    let accentClass = tokens.accent || "primary";
    
    // If it's a hex value, we use inline style. If it's a class name, we use class.
    const buttonStyle: React.CSSProperties = accentHex ? { backgroundColor: accentHex } : {};
    
    if (!accentHex && !accentClass.startsWith("bg-") && !accentClass.startsWith("text-")) {
      accentClass = `bg-${accentClass}`;
    }

    // Button Text Color
    const btnTextHex = getArbitraryColor(tokens.text_button);
    if (btnTextHex) buttonStyle.color = btnTextHex;
    const btnTextClass = tokens.text_button || "text-primary-foreground";

    // Border Color
    const borderClass = tokens.border_col || "border-border";

    return (
      <div className="flex-1 flex flex-col gap-2 border-l pl-6 min-w-[400px]">
        <label className="text-xs font-medium text-muted-foreground">
          Live Preview
        </label>
        <div className="border rounded-md overflow-hidden flex-1 min-h-[400px]">
          <div
            className={`relative w-full h-full flex items-center justify-center p-6 transition-colors duration-300 ${tokens.bg}`}
            style={bgStyle}
          >
            <div
              className={`relative w-full max-w-md p-8 flex flex-col gap-6 border transition-all duration-300 ${tokens.glass} ${tokens.radius} ${tokens.shadow || 'shadow-2xl'} ${borderClass}`}
            >
              <div>
                <h4
                  className={`text-3xl text-foreground mb-2 ${tokens.font_h}`}
                >
                  {currentItem.name || "Design System"}
                </h4>
                <p className="text-sm text-muted-foreground/90">
                  Experience the interface design language. This preview
                  demonstrates typography, radius, and color palette.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  className={`px-6 py-2.5 text-sm font-bold shadow-lg transition-transform active:scale-95 ${tokens.radius} ${!accentHex ? accentClass : ''} ${!btnTextHex ? btnTextClass : ''}`}
                  style={buttonStyle}
                >
                  Primary Action
                </button>
                <button
                  className={`px-6 py-2.5 text-sm font-medium text-foreground hover:bg-white/10 transition-colors border ${borderClass} ${tokens.radius}`}
                >
                  Secondary
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const tabs: { key: keyof DesignData; label: string }[] = [
    { key: "design_systems", label: "Design Systems" },
    { key: "menu_layouts", label: "Menu Layouts" },
    { key: "landing_page_styles", label: "Landing Pages" },
  ];

  return (
    <div className="flex flex-col h-full p-6 space-y-4 overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Design Configuration
          </h2>
          <p className="text-muted-foreground">
            Manage design systems, menu layouts, and landing page styles.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadData} disabled={loading}>
            <RefreshCw
              className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          <Button onClick={handleSave} disabled={loading || !!error}>
            <Save className="w-4 h-4 mr-2" />
            Save Changes
          </Button>
        </div>
      </div>

      <div className="flex gap-2 border-b border-border pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium rounded-t-md transition-colors ${
              activeTab === tab.key
                ? "bg-secondary text-secondary-foreground border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-4 bg-secondary/10 p-2 rounded-md">
        <div className="flex-1 flex items-center gap-2">
          <span className="text-sm font-medium whitespace-nowrap">
            Select Item:
          </span>
          <select
            className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            value={selectedId || ""}
            onChange={(e) => setSelectedId(e.target.value)}
            onWheel={handleWheel}
          >
            {data[activeTab].map((item) => (
              <option key={item.id} value={item.id}>
                {item.name ? `${item.name} (${item.id})` : item.id}
              </option>
            ))}
          </select>
        </div>
        <Button variant="outline" size="sm" onClick={handleAddItem}>
          <Plus className="w-4 h-4 mr-2" />
          New
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={handleDeleteItem}
          disabled={!selectedId}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Delete
        </Button>
      </div>

      <div className="flex-1 flex flex-col gap-4 min-h-[600px]">
        {error && (
          <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 p-2 rounded">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <div className="flex-1 flex gap-6">
          <div className="flex-1 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">
                ID (Unique Identifier)
              </label>
              <input
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                value={selectedId || ""}
                onChange={(e) => handleIdChange(e.target.value)}
                disabled={!selectedId}
              />
            </div>

            {activeTab === "design_systems" && selectedId && (
              <div className="flex flex-col gap-4 p-4 border rounded-md bg-secondary/20">
                <div className="flex items-center gap-2 mb-1 pb-2 border-b border-border/50">
                  <Palette className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Visual Controls</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Colors */}
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full overflow-hidden border border-input shadow-sm relative">
                      <input
                        type="color"
                        className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 cursor-pointer p-0 border-0"
                        value={getPickerColor("bg")}
                        onChange={(e) =>
                          handleColorChange("bg", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium">Background</span>
                      <code className="text-[10px] text-muted-foreground">
                        {getPickerColor("bg")}
                      </code>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full overflow-hidden border border-input shadow-sm relative">
                      <input
                        type="color"
                        className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 cursor-pointer p-0 border-0"
                        value={getPickerColor("accent")}
                        onChange={(e) =>
                          handleColorChange("accent", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium">
                        Accent / Button
                      </span>
                      <code className="text-[10px] text-muted-foreground">
                        {getPickerColor("accent")}
                      </code>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full overflow-hidden border border-input shadow-sm relative">
                      <input
                        type="color" 
                        className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 cursor-pointer p-0 border-0"
                        value={getPickerColor("text_button")}
                        onChange={(e) =>
                          handleColorChange("text_button", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium flex items-center gap-1">
                        <MousePointer2 className="w-3 h-3" />
                        Button Text
                      </span>
                      <code className="text-[10px] text-muted-foreground">
                        {getPickerColor("text_button")}
                      </code>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full overflow-hidden border border-input shadow-sm relative">
                      <input
                        type="color"
                        className="absolute inset-0 w-[150%] h-[150%] -top-1/4 -left-1/4 cursor-pointer p-0 border-0"
                        value={getPickerColor("border_col")}
                        onChange={(e) =>
                          handleColorChange("border_col", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium">Border Color</span>
                      <code className="text-[10px] text-muted-foreground">
                        {getPickerColor("border_col")}
                      </code>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Radius */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium flex items-center gap-1.5 text-muted-foreground">
                      <BoxSelect className="w-3 h-3" /> Radius
                    </label>
                    <select
                      className="flex h-8 w-full items-center justify-between rounded-md border border-input bg-background px-2 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                      value={getTokenValue("radius")}
                      onChange={(e) =>
                        handleTokenChange("radius", e.target.value)
                      }
                    >
                      <option value="rounded-none">None (Square)</option>
                      <option value="rounded-sm">Small</option>
                      <option value="rounded-md">Medium</option>
                      <option value="rounded-lg">Large</option>
                      <option value="rounded-xl">Extra Large</option>
                      <option value="rounded-2xl">2XL</option>
                      <option value="rounded-3xl">3XL</option>
                      <option value="rounded-full">Full (Pill)</option>
                    </select>
                  </div>

                  {/* Typography */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium flex items-center gap-1.5 text-muted-foreground">
                      <Type className="w-3 h-3" /> Typography
                    </label>
                    <select
                      className="flex h-8 w-full items-center justify-between rounded-md border border-input bg-background px-2 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                      value={getTokenValue("font_h")}
                      onChange={(e) =>
                        handleTokenChange("font_h", e.target.value)
                      }
                    >
                      <option value="tracking-tighter font-bold">
                        Modern Bold
                      </option>
                      <option value="tracking-tight font-medium">
                        Clean Medium
                      </option>
                      <option value="tracking-normal font-black">
                        Heavy Normal
                      </option>
                      <option value="tracking-widest font-light">
                        Wide Light
                      </option>
                      <option value="font-serif italic">Serif Italic</option>
                      <option value="font-mono uppercase">
                        Mono Uppercase
                      </option>
                    </select>
                  </div>
                </div>

                {/* Shadow */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium flex items-center gap-1.5 text-muted-foreground">
                    <Layout className="w-3 h-3" /> Shadow Depth
                  </label>
                  <select
                    className="flex h-8 w-full items-center justify-between rounded-md border border-input bg-background px-2 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    value={getTokenValue("shadow")}
                    onChange={(e) =>
                      handleTokenChange("shadow", e.target.value)
                    }
                  >
                    <option value="shadow-none">None</option>
                    <option value="shadow-sm">Small</option>
                    <option value="shadow-md">Medium</option>
                    <option value="shadow-lg">Large</option>
                    <option value="shadow-xl">Extra Large</option>
                    <option value="shadow-2xl">2XL (Heavy)</option>
                  </select>
                </div>

                {/* Glass */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium flex items-center gap-1.5 text-muted-foreground">
                    <Sparkles className="w-3 h-3" /> Glass Effect (Tailwind
                    Classes)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      className="flex h-8 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      value={getTokenValue("glass")}
                      onChange={(e) =>
                        handleTokenChange("glass", e.target.value)
                      }
                      placeholder="e.g. bg-white/5 backdrop-blur-md"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1 flex-1">
              <label className="text-xs font-medium text-muted-foreground">
                Configuration (JSON)
              </label>
              <textarea
                className="flex-1 w-full p-4 font-mono text-base bg-secondary/20 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                value={jsonInput}
                onChange={(e) => handleJsonChange(e.target.value)}
                spellCheck={false}
                disabled={!selectedId}
              />
            </div>

            <div className="text-xs text-muted-foreground">
              {selectedId ? `Editing "${selectedId}"` : "No item selected"}
            </div>
          </div>

          {renderPreview()}
        </div>
      </div>
    </div>
  );
};

export default AdminDesignPanel;
