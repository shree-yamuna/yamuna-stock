/**
 * SearchInput Molecule Component
 *
 * Combines Input atom with search icon and clear button.
 * Pure component: props in, JSX out, no business logic.
 * Keyboard accessible.
 */

import React, { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  label,
}: SearchInputProps): React.ReactElement {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1">
        <Input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          label={label}
        />
      </div>
      {value && (
        <Button
          variant="secondary"
          onClick={() => onChange("")}
          className="mt-6"
          aria-label="Clear search"
        >
          ✕
        </Button>
      )}
    </div>
  );
}
