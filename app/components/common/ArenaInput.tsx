"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import clsx from "clsx";

interface ArenaInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  leftElement?: ReactNode;
  rightElement?: ReactNode;
}

export function ArenaInput({
  label,
  error,
  leftElement,
  rightElement,
  className,
  id,
  ...props
}: ArenaInputProps) {
  const inputId = id || props.name;

  return (
    <div className="arena-field">
      <div className="arena-field__label-row">
        <label className="arena-field__label" htmlFor={inputId}>{label}</label>
        {rightElement}
      </div>
      <div className="arena-field__control">
        {leftElement && <span className="arena-field__left">{leftElement}</span>}
        <input
          id={inputId}
          className={clsx(
            "arena-input",
            leftElement && "arena-input--with-left",
            error && "arena-input--error",
            className,
          )}
          {...props}
        />
      </div>
      {error && <p className="arena-field__error">{error}</p>}
    </div>
  );
}
