"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";

interface AdminLoginFormProps {
  firebaseConfigured: boolean;
  authReady: boolean;
}

export function AdminLoginForm({ firebaseConfigured, authReady }: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your administrator email or username and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const payload = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok) {
        setError(payload.error || "Unable to authenticate. Please verify your credentials.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Network error while contacting the authentication server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="liquid-glass w-full max-w-md rounded-[2.25rem] p-7 sm:p-10">
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="rounded-3xl border border-[#FAF5F0]/75 bg-[#FAF5F0]/60 p-3 shadow-sm">
          <BrandLogo variant="transparent" size="lg" className="h-20 w-20 sm:h-24 sm:w-24" />
        </div>
        <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.3em] text-[#7A3B3A]">
          Private Atelier Console
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-[#3A0706]">
          Administrator Sign In
        </h1>
      </div>

      {!authReady && (
        <div
          role="alert"
          className="relative z-10 mt-5 flex items-start gap-2.5 rounded-2xl border border-[#491012]/25 bg-[#FAF5F0]/80 p-3.5 text-xs text-[#491012]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            Firebase authentication is not configured yet. Add your{" "}
            <strong className="font-semibold">House of Reva</strong> Firebase credentials to{" "}
            <code className="font-mono font-semibold">.env.local</code> (see{" "}
            <code className="font-mono font-semibold">docs/FIREBASE_SETUP.md</code>).
          </p>
        </div>
      )}

      {authReady && !firebaseConfigured && (
        <div className="relative z-10 mt-5 flex items-start gap-2.5 rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/70 p-3 text-xs text-[#491012]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            Running pre-Firebase local server auth. Add your{" "}
            <strong className="font-semibold">House of Reva</strong> keys to{" "}
            <code className="font-mono font-semibold">.env.local</code> to switch live to Firebase
            Auth, Firestore &amp; Storage.
          </p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="relative z-10 mt-5 flex items-start gap-2.5 rounded-2xl border border-[#491012]/40 bg-[#491012]/10 p-3.5 text-xs sm:text-sm text-[#3A0706]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#491012]" />
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="relative z-10 mt-6 space-y-4" noValidate>
        <div>
          <label
            htmlFor="admin-email"
            className="block text-xs font-medium uppercase tracking-[0.18em] text-[#491012] mb-1.5"
          >
            Email or Username
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7A3B3A]" />
            <input
              id="admin-email"
              type="text"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="atelier@houseofreva.com"
              className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/85 pl-11 pr-4 py-3 text-sm text-[#3A0706] placeholder:text-[#9E8978] focus:border-[#491012] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-xs font-medium uppercase tracking-[0.18em] text-[#491012] mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7A3B3A]" />
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter administrator password"
              className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/85 pl-11 pr-11 py-3 text-sm text-[#3A0706] placeholder:text-[#9E8978] focus:border-[#491012] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7A3B3A] hover:text-[#3A0706] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="pt-2">
          <LiquidGlassButton
            type="submit"
            variant="primary"
            size="lg"
            disabled={loading}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              "Sign In to Atelier"
            )}
          </LiquidGlassButton>
        </div>
      </form>
    </div>
  );
}
