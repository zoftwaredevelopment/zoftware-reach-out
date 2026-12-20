"use client";

import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="px-2.5 py-1.5 rounded-md text-sm font-medium text-slate-400 hover:text-[#3ecef7] hover:bg-[rgba(62,206,247,0.08)] transition-colors"
    >
      Sign out
    </button>
  );
}
