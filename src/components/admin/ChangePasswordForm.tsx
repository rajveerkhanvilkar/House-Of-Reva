"use client";

import React, { useState } from "react";
import { AlertCircle, Check, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { evaluatePasswordStrength } from "@/lib/validation";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";

export function ChangePasswordForm({ adminEmail }: { adminEmail: string }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }
    if (newPassword.length < 10 || strength.score < 2) {
      setError("Please choose a stronger password (minimum 10 characters with mixed characters).");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const payload = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(payload.error || "Unable to update password.");
        return;
      }

      setSuccess(payload.message || "Administrator password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setError("Network error while updating password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#7A3B3A]">
          Vault Security
        </p>
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3A0706]">
          Change Administrator Password
        </h2>
        <p className="mt-1 text-sm text-[#7A3B3A]">
          Signed in as <span className="font-medium text-[#491012]">{adminEmail}</span>. Current
          password verification is required before applying changes.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#491012]/40 bg-[#491012]/10 p-4 text-sm text-[#3A0706]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#491012]" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-[#491012]/25 bg-[#FAF5F0]/90 p-4 text-sm text-[#3A0706]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#491012]" />
          <p>{success}</p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="liquid-glass-subtle rounded-[1.75rem] p-5 sm:p-8 space-y-5"
        noValidate
      >
        {/* Current Password */}
        <div>
          <label
            htmlFor="current-password"
            className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#491012] mb-1.5"
          >
            Current Password
          </label>
          <div className="relative">
            <input
              id="current-password"
              type={showCurrent ? "text" : "password"}
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Verify current password"
              className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/90 px-4 pr-11 py-3 text-sm text-[#3A0706] focus:border-[#491012] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((p) => !p)}
              aria-label={showCurrent ? "Hide current password" : "Show current password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7A3B3A] cursor-pointer"
            >
              {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* New Password */}
        <div>
          <label
            htmlFor="new-password"
            className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#491012] mb-1.5"
          >
            New Password
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showNew ? "text" : "password"}
              autoComplete="new-password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Create a strong new password"
              className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/90 px-4 pr-11 py-3 text-sm text-[#3A0706] focus:border-[#491012] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowNew((p) => !p)}
              aria-label={showNew ? "Hide new password" : "Show new password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7A3B3A] cursor-pointer"
            >
              {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Strength Bar & Guidance */}
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#7A3B3A]">Strength</span>
              <span className="font-semibold text-[#491012]">{strength.label}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((level) => (
                <div
                  key={level}
                  className={`h-1.5 rounded-full transition-colors ${
                    strength.score >= level ? "bg-[#491012]" : "bg-[#D0BEB0]/70"
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-xs">
              {[
                { ok: strength.checks.length, text: "At least 10 characters" },
                { ok: strength.checks.uppercase, text: "Uppercase letter (A-Z)" },
                { ok: strength.checks.lowercase, text: "Lowercase letter (a-z)" },
                { ok: strength.checks.number, text: "At least one number (0-9)" },
                { ok: strength.checks.symbol, text: "Special symbol (!@#...)" },
              ].map((rule) => (
                <div
                  key={rule.text}
                  className={`flex items-center gap-1.5 ${
                    rule.ok ? "text-[#3A0706] font-medium" : "text-[#9E8978]"
                  }`}
                >
                  <Check className={`h-3.5 w-3.5 ${rule.ok ? "opacity-100" : "opacity-35"}`} />
                  <span>{rule.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Confirm Password */}
        <div>
          <label
            htmlFor="confirm-password"
            className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#491012] mb-1.5"
          >
            Confirm New Password
          </label>
          <div className="relative">
            <input
              id="confirm-password"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/90 px-4 pr-11 py-3 text-sm text-[#3A0706] focus:border-[#491012] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((p) => !p)}
              aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7A3B3A] cursor-pointer"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <LiquidGlassButton type="submit" variant="primary" size="lg" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Updating Password...
            </>
          ) : (
            <>
              <KeyRound className="h-4 w-4" />
              Update Password
            </>
          )}
        </LiquidGlassButton>
      </form>
    </div>
  );
}
