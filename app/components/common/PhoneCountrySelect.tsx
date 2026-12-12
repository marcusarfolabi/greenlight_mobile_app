"use client";

import Image from "next/image";
import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export interface PhoneCountryOption {
  value: string;
  label: string;
  dialCode: string;
}

interface PhoneCountrySelectProps {
  options: PhoneCountryOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export function PhoneCountrySelect({
  options,
  value,
  onChange,
  label = "Country dial code",
}: PhoneCountrySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const selected =
    options.find((option) => option.value === value) ?? options[0];
  const filteredOptions = options.filter((option) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return (
      option.label.toLowerCase().includes(term) ||
      option.dialCode.includes(term.replace("+", "")) ||
      option.value.includes(term)
    );
  });

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, []);

  const selectCountry = (option: PhoneCountryOption) => {
    onChange(option.value);
    setSearch("");
    setIsOpen(false);
  };

  return (
    <div className="phone-country-select" ref={containerRef}>
      <button
        type="button"
        className="phone-country-select__trigger"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() =>
          setIsOpen((current) => {
            if (!current) setSearch("");
            return !current;
          })
        }
      >
        <Image
          src={`https://flagcdn.com/w40/${selected.value}.png`}
          alt={`${selected.label} flag`}
          width={18}
          height={12}
          unoptimized
        />
        <span>+{selected.dialCode}</span>
        <ChevronDown
          size={12}
          className={isOpen ? "phone-country-select__chevron--open" : ""}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          className="phone-country-select__menu"
          role="listbox"
          aria-label={label}
        >
          <div className="phone-country-select__search">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search country or dial code"
              aria-label="Search countries"
            />
          </div>
          {filteredOptions.map((option) => {
            const isSelected = option.value === value;
            return (
              <button
                type="button"
                role="option"
                aria-selected={isSelected}
                className={
                  isSelected
                    ? "phone-country-select__option phone-country-select__option--selected"
                    : "phone-country-select__option"
                }
                key={option.value}
                onPointerUp={(event) => {
                  event.preventDefault();
                  selectCountry(option);
                }}
                onTouchEnd={(event) => {
                  event.preventDefault();
                  selectCountry(option);
                }}
                onClick={() => selectCountry(option)}
              >
                <Image
                  src={`https://flagcdn.com/w40/${option.value}.png`}
                  alt=""
                  width={18}
                  height={12}
                  unoptimized
                />
                <span>{option.label}</span>
                <b>+{option.dialCode}</b>
                {isSelected && (
                  <Check size={14} strokeWidth={3} aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
