/**
 * SignupForm Organism Component
 *
 * Full name + Email + password form.
 * Premium architecture following Atomic Design.
 */

import React, { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";

interface SignupFormProps {
  onSubmit: (name: string, email: string, password: string) => Promise<void>;
  errorMessage?: string;
  isLoading?: boolean;
}

export function SignupForm({
  onSubmit,
  errorMessage,
  isLoading = false,
}: SignupFormProps): React.ReactElement {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Basic client-side validation
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = "Full name is required";
    }

    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    await onSubmit(name, email, password);
  };

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 animate-in">
      <div className="space-y-4">
        {/* Full Name Field */}
        <Input
          label="Full Name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearError("name");
          }}
          error={errors.name}
          placeholder="John Doe"
          disabled={isLoading}
        />

        {/* Email Field */}
        <Input
          label="Email Address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearError("email");
          }}
          error={errors.email}
          placeholder="name@company.com"
          disabled={isLoading}
        />

        {/* Password Field */}
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearError("password");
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
        Create your free account
      </Button>
    </form>
  );
}
