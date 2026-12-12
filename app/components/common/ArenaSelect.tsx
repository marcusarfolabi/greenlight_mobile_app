"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import clsx from "clsx";

export interface ArenaSelectOption {
  value: string;
  label: string;
}

interface ArenaSelectProps {
  label: string;
  name: string;
  options: ArenaSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
}

export function ArenaSelect({
  label,
  name,
  options,
  value,
  onChange,
  placeholder = "Select an option",
  error,
  required,
}: ArenaSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div className="arena-field arena-select" ref={containerRef}>
      <div className="arena-field__label-row">
        <label className="arena-field__label" htmlFor={name}>{label}</label>
      </div>
      <input type="hidden" name={name} value={value} required={required} />
      <button
        id={name}
        type="button"
        className={clsx(
          "arena-select__trigger",
          error && "arena-select__trigger--error",
          isOpen && "arena-select__trigger--open",
        )}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span className={clsx(!selected && "arena-select__placeholder")}>
          {selected?.label || placeholder}
        </span>
        <ChevronDown className={clsx(isOpen && "arena-select__chevron--open")} />
      </button>
      {error && <p className="arena-field__error">{error}</p>}
      {isOpen && (
        <div className="arena-select__menu" role="listbox" aria-label={label}>
          {options.map((option) => (
            <button
              type="button"
              role="option"
              aria-selected={value === option.value}
              className={clsx(
                "arena-select__option",
                value === option.value && "arena-select__option--selected",
              )}
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
            >
              <span>{option.label}</span>
              {value === option.value && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
