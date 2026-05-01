import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/organisms/AppShell";

// Pages that don't use the AppShell layout
const PUBLIC_ROUTES = ["/login"];

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const isPublicRoute = PUBLIC_ROUTES.includes(router.pathname);
  const [isAdmin, setIsAdmin] = useState(false);

  // Read isAdmin from pageProps if available (passed by getServerSideProps)
  useEffect(() => {
    if (typeof pageProps.isAdmin === "boolean") {
      setIsAdmin(pageProps.isAdmin);
    }
  }, [pageProps.isAdmin]);

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("access_token");
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include", // Include cookies in request
      });
    } catch {
      // ignore errors
    } finally {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      window.location.href = "/login";
    }
  };

  if (isPublicRoute) {
    return <Component {...pageProps} />;
  }

  return (
    <AppShell isAdmin={isAdmin} onLogout={handleLogout}>
      <Component {...pageProps} />
    </AppShell>
  );
}
