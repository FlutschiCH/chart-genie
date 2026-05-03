import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Mode } from "@/components/BuilderChat";

const DraggableScrollContainer = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);
  const dragged = useRef(false);

  // Momentum tracking
  const momentumID = useRef<number>(0);
  const velocity = useRef(0);
  const lastX = useRef(0);
  const lastTime = useRef(0);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = useCallback(() => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(Math.ceil(scrollLeft + clientWidth) < scrollWidth - 1);
    }
  }, []);

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);

    let resizeObserver: ResizeObserver | null = null;
    if (scrollRef.current) {
      resizeObserver = new ResizeObserver(() => checkScroll());
      resizeObserver.observe(scrollRef.current);
      if (scrollRef.current.firstElementChild) {
        resizeObserver.observe(scrollRef.current.firstElementChild);
      }
    }
    return () => {
      window.removeEventListener("resize", checkScroll);
      resizeObserver?.disconnect();
    };
  }, [checkScroll]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    cancelAnimationFrame(momentumID.current);
    isDragging.current = true;
    dragged.current = false;
    startX.current = e.pageX - scrollRef.current.offsetLeft;
    scrollLeft.current = scrollRef.current.scrollLeft;
    scrollRef.current.style.cursor = "grabbing";
    scrollRef.current.style.userSelect = "none";

    lastX.current = e.pageX;
    lastTime.current = Date.now();
    velocity.current = 0;
  };

  const handleMouseUpOrLeave = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    if (scrollRef.current) {
      scrollRef.current.style.cursor = "grab";
      scrollRef.current.style.removeProperty("user-select");
    }

    // Stop momentum if the mouse rested before releasing
    if (Date.now() - lastTime.current > 50) {
      velocity.current = 0;
    }

    const applyMomentum = () => {
      if (!scrollRef.current || isDragging.current) return;
      if (Math.abs(velocity.current) > 0.05) {
        scrollRef.current.scrollLeft -= velocity.current * 15;
        velocity.current *= 0.92; // Friction to slow it down smoothly
        checkScroll();
        momentumID.current = requestAnimationFrame(applyMomentum);
      }
    };

    momentumID.current = requestAnimationFrame(applyMomentum);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !scrollRef.current) return;
    e.preventDefault();

    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = x - startX.current;
    if (Math.abs(walk) > 5) dragged.current = true;

    scrollRef.current.scrollLeft = scrollLeft.current - walk;
    checkScroll();

    const now = Date.now();
    const dt = now - lastTime.current;
    if (dt > 0) {
      const dx = e.pageX - lastX.current;
      velocity.current = dx / dt;
      lastX.current = e.pageX;
      lastTime.current = now;
    }
  };

  const handleClickCapture = (e: React.MouseEvent) => {
    if (dragged.current) {
      e.stopPropagation();
      e.preventDefault();
      dragged.current = false;
    }
  };

  useEffect(() => {
    return () => cancelAnimationFrame(momentumID.current);
  }, []);

  const maskStyle =
    canScrollLeft && canScrollRight
      ? "linear-gradient(to right, transparent, black 40px, black calc(100% - 40px), transparent)"
      : canScrollLeft
        ? "linear-gradient(to right, transparent, black 40px)"
        : canScrollRight
          ? "linear-gradient(to left, transparent, black 40px)"
          : "none";

  return (
    <div
      className="relative w-full"
      style={{ WebkitMaskImage: maskStyle, maskImage: maskStyle }}
    >
      <div
        ref={scrollRef}
        className={className}
        onScroll={checkScroll}
        onMouseDown={handleMouseDown}
        onMouseLeave={handleMouseUpOrLeave}
        onMouseUp={handleMouseUpOrLeave}
        onMouseMove={handleMouseMove}
        onClickCapture={handleClickCapture}
        style={{ cursor: "grab", touchAction: "pan-x" }}
      >
        {children}
      </div>
    </div>
  );
};

export const AiSuggestionsBox = ({
  isVisible,
  suggestions,
  mode,
  onImplement,
  onSelectSuggestion,
}: {
  isVisible: boolean;
  suggestions: string[];
  mode: Mode;
  onImplement: () => void;
  onSelectSuggestion: (suggestion: string) => void;
}) => {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
          className="w-full overflow-hidden shrink-0"
        >
          <div className="w-full">
            <DraggableScrollContainer className="flex items-center gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] py-1">
              {mode !== "code" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onImplement}
                  className="shrink-0 h-7 text-[11px] shadow-sm border-red-500/30 bg-red-500/10 hover:bg-red-500/20 backdrop-blur-md text-red-500 rounded-full px-3"
                >
                  Implement it
                </Button>
              )}
              {suggestions.map((sugg, i) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectSuggestion(sugg)}
                  className="shrink-0 h-7 text-[11px] shadow-sm border-border/50 bg-background/50 hover:bg-background/80 backdrop-blur-md text-foreground rounded-full px-3"
                >
                  {sugg}
                </Button>
              ))}
            </DraggableScrollContainer>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};