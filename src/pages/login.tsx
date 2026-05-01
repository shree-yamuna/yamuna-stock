/**
 * Login Page
 *
 * Renders LoginTemplate with LoginForm.
 * On submit: POST credentials to /api/auth/login
 * On success: redirect to catalog
 * On failure: display error message
 * If already authenticated: redirect to catalog
 */

import React, { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { LoginTemplate } from "@/components/templates/LoginTemplate";

export default function LoginPage(): React.ReactElement {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  // Check if user is already authenticated (only on mount)
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // First check if session cookie exists (server-side auth)
        // The cookie is HttpOnly so we can't read it directly, but we can check the session endpoint
        const response = await fetch("/api/auth/session", {
          credentials: "include", // Include cookies in request
        });

        if (response.ok) {
          // User is authenticated via cookie, redirect to catalog
          router.push("/");
          return;
        }

        // Fallback: check localStorage for client-side token
        const token = localStorage.getItem("access_token");
        if (token) {
          const tokenResponse = await fetch("/api/auth/session", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (tokenResponse.ok) {
            // User is authenticated, redirect to catalog
            router.push("/");
          } else {
            // Token is invalid, clear it
            localStorage.removeItem("access_token");
            localStorage.removeItem("refresh_token");
          }
        }
      } catch (error) {
        // Not authenticated, stay on login page
        console.error("Auth check error:", error);
      }
    };

    checkAuth();
  }, []);

  const handleSubmit = async (email: string, password: string) => {
    setErrorMessage("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || "Login failed");
        setIsLoading(false);
        return;
      }

      // Store session tokens in localStorage for client-side API calls
      if (data.session) {
        localStorage.setItem("access_token", data.session.access_token);
        localStorage.setItem("refresh_token", data.session.refresh_token);

        // Small delay to ensure localStorage is written before redirect
        setTimeout(() => {
          router.push("/");
        }, 100);
      } else {
        setErrorMessage("Login failed: no session returned");
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Login error:", error);
      setErrorMessage("An error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <LoginTemplate
      onSubmit={handleSubmit}
      errorMessage={errorMessage}
      isLoading={isLoading}
    />
  );
}
