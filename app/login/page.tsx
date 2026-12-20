"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Visible on production after a successful deploy of this commit. */
const DEPLOY_STAMP = "2026-12-20-nigeria-reset";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        setMessage(error.message);
        setLoading(false);
        return;
      }
      router.push("/");
    } catch (err: any) {
      setMessage(err?.message || "Could not reach auth. Check env keys.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a12]">
      <div className="max-w-md w-full space-y-8 p-8 bg-[#161622] border border-[rgba(62,206,247,0.12)] rounded-xl shadow-xl">
        <div>
          <h2 className="text-3xl font-bold text-center text-white">
            Zoftware Reach Out
          </h2>
          <p className="mt-2 text-center text-slate-400">
            Sign in to your account
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSignIn}>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-300">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-[rgba(62,206,247,0.2)] rounded-md bg-[#0a0a12] text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#3ecef7]"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-300">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-[rgba(62,206,247,0.2)] rounded-md bg-[#0a0a12] text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#3ecef7]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-[#0a0a12] bg-[#3ecef7] hover:bg-[#aeeaf7] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#3ecef7] disabled:opacity-50"
          >
            {loading ? "Processing..." : "Sign In"}
          </button>
          {message && (
            <p className="text-sm text-center text-red-400">{message}</p>
          )}
        </form>
        <p className="text-[10px] text-center text-slate-600">build {DEPLOY_STAMP}</p>
      </div>
    </div>
  );
}
