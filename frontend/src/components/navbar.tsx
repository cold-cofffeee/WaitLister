"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";

export function Navbar() {
  const { user, isLoading, isImpersonating, logout, stopImpersonation } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const handleStopImpersonation = () => {
    stopImpersonation();
    router.push("/admin");
  };

  return (
    <>
      {/* Impersonation banner */}
      {isImpersonating && (
        <div className="bg-amber-500 px-4 py-2 text-center text-sm font-medium text-white">
          ⚠️ You are impersonating <strong>{user?.email}</strong>.{" "}
          <button onClick={handleStopImpersonation} className="ml-2 underline hover:no-underline">
            Return to admin
          </button>
        </div>
      )}

      <nav className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/" className="text-xl font-bold text-brand-700 dark:text-brand-400">
            🚀 LaunchList
          </Link>

          <div className="flex items-center gap-4">
            {isLoading ? null : user ? (
              <>
                <Link href="/dashboard" className="text-sm text-gray-600 hover:text-brand-700 dark:text-gray-400 dark:hover:text-brand-400">
                  Dashboard
                </Link>
                {user.role === "admin" && !isImpersonating && (
                  <Link href="/admin" className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">
                    Admin
                  </Link>
                )}
                <span className="text-sm text-gray-400 dark:text-gray-500">{user.email}</span>
                <button
                  onClick={handleLogout}
                  className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm text-gray-600 hover:text-brand-700 dark:text-gray-400">
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </>
  );
}
