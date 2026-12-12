"use client";

import type { TextareaHTMLAttributes } from "react";
import clsx from "clsx";

interface ArenaTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export function ArenaTextarea({
  label,
  error,
  className,
  id,
  name,
  rows = 5,
  ...props
}: ArenaTextareaProps) {
  const textareaId = id || name;

  return (
    <div className="arena-field">
      <div className="arena-field__label-row">
        <label className="arena-field__label" htmlFor={textareaId}>{label}</label>
      </div>
      <textarea
        id={textareaId}
        name={name}
        rows={rows}
        className={clsx("arena-textarea", error && "arena-textarea--error", className)}
        {...props}
      />
      {error && <p className="arena-field__error">{error}</p>}
    </div>
  );
}
