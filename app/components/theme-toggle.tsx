"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useTheme } from "./theme-provider";

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!isClient) return <div className="theme-toggle-placeholder" />;

  const toggleTheme = () => {
    setTheme(resolvedTheme === "light" ? "dark" : "light");
  };

  return (
    <motion.button
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9, y: 3 }}
      onClick={toggleTheme}
      className="theme-toggle"
      type="button"
      aria-label="Toggle theme"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={resolvedTheme}
          initial={{ y: -20, opacity: 0, rotate: -90 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: 20, opacity: 0, rotate: 90 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className="theme-toggle__icon"
        >
          {resolvedTheme === "light" ? (
            <Sun size={18} strokeWidth={2.5} aria-hidden="true" />
          ) : (
            <Moon size={18} strokeWidth={2.5} aria-hidden="true" />
          )}
        </motion.span>
      </AnimatePresence>

      <span className="theme-toggle__tooltip">{resolvedTheme} mode</span>
    </motion.button>
  );
}
