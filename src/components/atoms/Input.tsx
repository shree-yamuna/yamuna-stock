/**
 * Input Atom Component
 *
 * Text input with optional label and error state.
 * Redesigned for a sleek, modern look with enhanced focus states.
 */

import React, { forwardRef } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ error, label, className = "", id, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label
            htmlFor={id}
            className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={`
            flex h-12 w-full rounded-lg border-2 bg-background px-4 py-2 text-sm ring-offset-background 
            file:border-0 file:bg-transparent file:text-sm file:font-medium 
            placeholder:text-muted-foreground/60
            transition-all duration-200
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0
            disabled:cursor-not-allowed disabled:opacity-50
            ${
              error
                ? "border-destructive/50 focus-visible:ring-destructive"
                : "border-input hover:border-primary/30 focus-visible:border-primary"
            }
            ${className}
          `.trim()}
          {...props}
        />
        {error && (
          <span className="text-[11px] font-medium text-destructive ml-1 animate-in">
            {error}
          </span>
        )}
      </div>
    );
  },
);

Input.displayName = "Input";
