/**
 * LoginTemplate Component
 *
 * Centered login form with premium branding and mesh background.
 */

import React from "react";
import { LoginForm } from "@/components/organisms/LoginForm";
import Link from "next/link";

interface LoginTemplateProps {
  onSubmit: (email: string, password: string) => Promise<void>;
  errorMessage?: string;
  isLoading?: boolean;
}

export function LoginTemplate({
  onSubmit,
  errorMessage,
  isLoading = false,
}: LoginTemplateProps): React.ReactElement {
  return (
    <div className="min-h-screen bg-mesh flex flex-col items-center justify-center p-6 sm:p-8">
      <div className="w-full max-w-[440px] animate-in space-y-8">
        {/* Branding */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="h-14 w-14 bg-primary rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20 rotate-3 hover:rotate-0 transition-transform duration-300">
            <svg
              className="h-8 w-8 text-primary-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Yamuna
            </h1>
            <p className="text-muted-foreground mt-2 font-medium">
              Inventory & Clothing Management
            </p>
          </div>
        </div>

        {/* Login Form Card */}
        <div className="glass rounded-[2rem] p-8 sm:p-10 shadow-2xl relative overflow-hidden group transition-all duration-500 hover:shadow-primary/5">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors"></div>
          
          <div className="relative">
            <h2 className="text-2xl font-bold text-foreground mb-8">
              Welcome back
            </h2>

            <LoginForm
              onSubmit={onSubmit}
              errorMessage={errorMessage}
              isLoading={isLoading}
            />

            {/* Support/Links */}
            <div className="mt-8 pt-8 border-t border-border flex flex-col items-center space-y-4">
              <p className="text-sm text-muted-foreground">
                Don't have an account?{" "}
                <Link
                  href="/signup"
                  className="text-primary font-bold hover:underline underline-offset-4"
                >
                  Create one now
                </Link>
              </p>
              
              <div className="flex gap-4">
                <a href="#" className="text-xs text-muted-foreground hover:text-primary transition-colors">Help Center</a>
                <span className="text-border">•</span>
                <a href="#" className="text-xs text-muted-foreground hover:text-primary transition-colors">Privacy Policy</a>
              </div>
            </div>
          </div>
        </div>
        
        <p className="text-center text-xs text-muted-foreground/60 uppercase tracking-widest font-bold">
          Empowering your fashion business
        </p>
      </div>
    </div>
  );
}
