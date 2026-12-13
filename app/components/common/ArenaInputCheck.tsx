"use client";

import React from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { Info, Check } from "lucide-react";
import clsx from "clsx";

interface InputCheckProps {
    id?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: string;
    description?: string;
    info?: string;
    disabled?: boolean;
    className?: string;
}

export const ArenaInputCheck = ({
    id,
    checked,
    onChange,
    label,
    description,
    info,
    disabled,
    className,
}: InputCheckProps) => {
    return (
        <Tooltip.Provider>
            <div
                className={clsx(
                    "flex items-center justify-between p-0 rounded-xl transition-all",
                    disabled && "opacity-60 cursor-not-allowed",
                    className
                )}
            >
                {/* Left side: Label and Tooltip Info Icon */}
                <div className="flex items-center gap-2">
                    {label && (
                        <div className="grid gap-1">
                            <label
                                htmlFor={id}
                                className={clsx(
                                    "text-sm font-bold text-foreground select-none",
                                    !disabled && "cursor-pointer"
                                )}
                            >
                                {label}
                            </label>
                            {description && (
                                <span
                                    id={id ? `${id}-description` : undefined}
                                    className="text-xs text-muted-foreground"
                                >
                                    {description}
                                </span>
                            )}
                        </div>
                    )}

                    {info && (
                        <Tooltip.Root>
                            <Tooltip.Trigger asChild>
                                <Info size={14} className="text-muted-foreground cursor-help" />
                            </Tooltip.Trigger>
                            <Tooltip.Content
                                className="bg-slate-900 text-white text-xs p-3 rounded-lg max-w-xs shadow-xl animate-in fade-in zoom-in-95"
                                sideOffset={5}
                            >
                                {info}
                                <Tooltip.Arrow className="fill-slate-900" />
                            </Tooltip.Content>
                        </Tooltip.Root>
                    )}
                </div>

                {/* Right side: Fully Custom Styled Checkbox Container */}
                <label
                    className={clsx(
                        "relative flex items-center justify-center h-6 w-6 select-none",
                        !disabled && "cursor-pointer"
                    )}
                >
                    {/* Screen-reader only invisible checkbox */}
                    <input
                        id={id}
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={(e) => onChange(e.target.checked)}
                        aria-describedby={
                            description && id ? `${id}-description` : undefined
                        }
                        className="sr-only"
                    />

                    {/* Custom Checkbox Frame */}
                    <div
                        className={clsx(
                            "flex items-center justify-center w-5 h-5 rounded-md border-2 transition-all duration-200",
                            checked
                                ? "bg-brand-primary border-brand-primary scale-100"
                                : "bg-muted/10 border-brand-leaf/60 hover:border-brand-primary/50"
                        )}
                    >
                        {/* Checkmark Icon Animation */}
                        <Check
                            size={12}
                            strokeWidth={3}
                            className={clsx(
                                "text-white transition-all duration-200 transform scale-0",
                                checked && "scale-100"
                            )}
                        />
                    </div>
                </label>
            </div>
        </Tooltip.Provider>
    );
};

export default ArenaInputCheck;
