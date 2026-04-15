/**
 * Signup Page
 */

import React, { useState } from "react";
import { useRouter } from "next/router";
import { SignupTemplate } from "@/components/templates/SignupTemplate";

export default function SignupPage(): React.ReactElement {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (name: string, email: string, password: string) => {
    setErrorMessage("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || "Signup failed");
        setIsLoading(false);
        return;
      }

      // If signup successful, we might need email confirmation or we can auto-login
      // For now, redirect to login with success message
      alert("Account created successfully! Please sign in.");
      router.push("/login");
    } catch (error) {
      console.error("Signup error:", error);
      setErrorMessage("An error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <SignupTemplate
      onSubmit={handleSubmit}
      errorMessage={errorMessage}
      isLoading={isLoading}
    />
  );
}
