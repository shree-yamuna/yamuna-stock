/**
 * Label Atom Component
 *
 * Form label for accessibility.
 * Styled to match the premium design system.
 */

import React from "react";

interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  children: React.ReactNode;
  required?: boolean;
}

export function Label({
  children,
  required = false,
  className = "",
  ...props
}: LabelProps): React.ReactElement {
  return (
    <label
      className={`text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1 ${className}`.trim()}
      {...props}
    >
      {children}
      {required && <span className="text-destructive ml-0.5">*</span>}
    </label>
  );
}
