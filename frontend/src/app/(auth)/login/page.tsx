"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const DEMO_ACCOUNTS = [
  { email: "admin@cphl.demo", label: "SysAdmin", detail: "Full System Admin" },
  {
    email: "auditor@cphl.demo",
    label: "Auditor",
    detail: "Strictly Read-Only",
  },
  {
    email: "qms.lead@cphl.demo",
    label: "QMS Lead",
    detail: "Tier 2 Leader · QMS",
  },
  {
    email: "safety.lead@cphl.demo",
    label: "Safety Lead",
    detail: "Tier 2 Leader · Safety",
  },
  {
    email: "qms.member@cphl.demo",
    label: "QMS Member",
    detail: "Tier 2 Member · QMS",
  },
  {
    email: "safety.member@cphl.demo",
    label: "Safety Member",
    detail: "Tier 2 Member · Safety",
  },
  {
    email: "staff@cphl.demo",
    label: "General User",
    detail: "Pending BSL-3 Retraining",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Pre-warm sleeping Render Free backend as soon as visitor lands on /login
  useEffect(() => {
    fetch("/api/health", { cache: "no-store" }).catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error || "Sign-in failed. Please verify your credentials.",
        );
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please retry.");
      setLoading(false);
    }
  }

  return (
    <div className="login-page min-h-screen bg-background grid lg:grid-cols-12">
      {/* Left institutional panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#071426] p-10 text-white relative overflow-hidden">
        <Image
          src="/images/verified/cphl-yaba-building-ihvn-1.jpg"
          fill
          sizes="42vw"
          preload
          alt="CPHL National Biorepository Center commissioning, IHVN photograph, 2022"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-500 text-slate-950">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-semibold">CPHL Internal Portal</div>
            <div className="text-[11px] uppercase tracking-[0.12em] text-slate-300">
              Operations &amp; Compliance
            </div>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="font-serif text-3xl font-medium leading-tight text-white">
            Your work. Connected.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Role-scoped access for General Staff, QMS &amp; Safety Unit Members,
            Tier 2 Leaders, System Administrators, and Read-Only Auditors. Every
            action is validated server-side and logged to the institutional
            audit trail.
          </p>
        </div>

        <div className="relative text-xs text-slate-400">
          CPHL commissioning · IHVN photograph, 2022 · Demonstration environment
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:col-span-7">
        <div className="mx-auto w-full max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-muted hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Public Portal
          </Link>

          <h2 className="mt-6 font-serif text-3xl font-medium text-foreground">
            Welcome to your workspace.
          </h2>
          <p className="mt-1.5 text-sm text-foreground-muted">
            Enter your institutional credentials to access your role-scoped
            workspace.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Institutional Email</Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="name@cphl.demo"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  Sign In
                </>
              )}
            </Button>
          </form>

          {/* Clearly labeled Demo Account Quick Fill */}
          <div className="mt-8 rounded-lg border border-border bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Seeded Demo Accounts
              </span>
              <Badge variant="neutral">Password: CphlDemo!2026</Badge>
            </div>
            <p className="mt-1 text-[11px] text-foreground-subtle">
              Click any role below to pre-fill credentials and inspect its
              server-enforced experience.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("CphlDemo!2026");
                    setError(null);
                  }}
                  className="flex flex-col items-start rounded-md border border-border px-2.5 py-1.5 text-left transition-colors hover:border-accent hover:bg-surface-muted cursor-pointer"
                >
                  <span className="text-xs font-medium text-foreground">
                    {acc.label}
                  </span>
                  <span className="text-[10px] text-foreground-subtle">
                    {acc.detail}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
