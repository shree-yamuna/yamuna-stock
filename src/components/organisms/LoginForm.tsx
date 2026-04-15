/**
 * LoginForm Organism Component
 *
 * Email + password form with error display.
 * Pure component: receives onSubmit callback and optional errorMessage prop.
 * Displays generic error message (does not reveal which field is wrong).
 * No data fetching, no Supabase imports.
 */

import React, { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";

interface LoginFormProps {
  onSubmit: (email: string, password: string) => Promise<void>;
  errorMessage?: string;
  isLoading?: boolean;
}

export function LoginForm({
  onSubmit,
  errorMessage,
  isLoading = false,
}: LoginFormProps): React.ReactElement {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Basic client-side validation
    const newErrors: Record<string, string> = {};

    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!password) {
      newErrors.password = "Password is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    await onSubmit(email, password);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 animate-in">
      <div className="space-y-4">
        {/* Email Field */}
        <Input
          label="Email Address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) {
              setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors.email;
                return newErrors;
              });
            }
          }}
          error={errors.email}
          placeholder="name@company.com"
          disabled={isLoading}
        />

        {/* Password Field */}
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errors.password) {
              setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors.password;
                return newErrors;
              });
            }
          }}
          error={errors.password}
          placeholder="••••••••"
          disabled={isLoading}
        />
      </div>

      {/* Generic Error Message */}
      {errorMessage && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-[13px] font-medium text-destructive animate-in">
          {errorMessage}
        </div>
      )}

      {/* Submit Button */}
      <Button
        type="submit"
        variant="primary"
        isLoading={isLoading}
        className="w-full"
      >
        Sign in to your account
      </Button>
    </form>

  );
}
