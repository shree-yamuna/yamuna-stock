/**
 * FormField Molecule Component
 *
 * Combines Label + Input + error message.
 * Pure component: props in, JSX out, no business logic.
 * Keyboard accessible.
 */

import React, { useId } from "react";
import { Label } from "@/components/atoms/Label";
import { Input } from "@/components/atoms/Input";

interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  required?: boolean;
}

export function FormField({
  label,
  error,
  required = false,
  id,
  ...inputProps
}: FormFieldProps): React.ReactElement {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <div className="animate-in">
      <Input
        id={fieldId}
        label={label}
        error={error}
        {...inputProps}
      />
    </div>
  );
}


