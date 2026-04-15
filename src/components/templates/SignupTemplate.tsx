/**
 * SignupTemplate Component
 *
 * Page-level layout for the signup page.
 */

import React from "react";
import { SignupForm } from "@/components/organisms/SignupForm";
import Link from "next/link";

interface SignupTemplateProps {
  onSubmit: (name: string, email: string, password: string) => Promise<void>;
  errorMessage?: string;
  isLoading?: boolean;
}

export function SignupTemplate({
  onSubmit,
  errorMessage,
  isLoading = false,
}: SignupTemplateProps): React.ReactElement {
  return (
    <div className="min-h-screen bg-mesh flex flex-col items-center justify-center p-6 sm:p-8">
      <div className="w-full max-w-[440px] animate-in space-y-8">
        {/* Branding */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="h-14 w-14 bg-primary rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20 -rotate-3 hover:rotate-0 transition-transform duration-300">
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
                d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Join Yamuna
            </h1>
            <p className="text-muted-foreground mt-2 font-medium">
              Start managing your inventory better
            </p>
          </div>
        </div>

        {/* Signup Form Card */}
        <div className="glass rounded-[2rem] p-8 sm:p-10 shadow-2xl relative overflow-hidden group transition-all duration-500 hover:shadow-primary/5">
          <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors"></div>
          
          <div className="relative">
            <h2 className="text-2xl font-bold text-foreground mb-8">
              Create account
            </h2>

            <SignupForm
              onSubmit={onSubmit}
              errorMessage={errorMessage}
              isLoading={isLoading}
            />

            {/* Support/Links */}
            <div className="mt-8 pt-8 border-t border-border flex flex-col items-center space-y-4">
              <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="text-primary font-bold hover:underline underline-offset-4"
                >
                  Sign in here
                </Link>
              </p>
              
              <div className="flex gap-4">
                <p className="text-[10px] text-muted-foreground/60 text-center uppercase tracking-tighter">
                  By signing up, you agree to our Terms of Service
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
