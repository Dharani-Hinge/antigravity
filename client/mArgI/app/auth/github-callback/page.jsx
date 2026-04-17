"use client";

import { useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { syncGithub } from "@/actions/portfolio";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

function GitHubCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status, update } = useSession();
  const syncStarted = useRef(false);

  useEffect(() => {
    if (status === "loading" || syncStarted.current) return;

    const code = searchParams.get("code");
    if (!code) {
      toast.error("No code received from GitHub");
      router.push("/portfolio-vault");
      return;
    }

    if (!session?.accessToken) {
      // Don't error yet, wait for session
      return;
    }

    const handleSync = async () => {
      syncStarted.current = true;
      try {
        const redirectUri = window.location.origin + window.location.pathname;
        const response = await syncGithub(session.accessToken, code, redirectUri);
        
        // Refresh the session with the actual token returned from backend
        // This ensures the UI updates IMMEDIATELY without a refresh
        await update({ 
          githubToken: response.githubToken,
          plan: response.user?.plan // Optional: sync other fields too if needed
        });
        
        toast.success("GitHub connected successfully!");
        router.push("/portfolio-vault");
      } catch (error) {
        console.error(error);
        // If it failed because code was already used, it might have actually succeeded the first time
        if (error.message.includes("incorrect or expired")) {
           router.push("/portfolio-vault");
           return;
        }
        toast.error(error.message || "Failed to sync GitHub account");
        router.push("/portfolio-vault");
      }
    };

    handleSync();
  }, [status, session, searchParams, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
      <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 flex flex-col items-center space-y-6 max-w-sm w-full">
        <div className="relative">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center animate-pulse">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        </div>
        <div className="text-center space-y-2">
          <h2 className="text-xl font-bold text-slate-800">Finalizing Connection</h2>
          <p className="text-sm text-slate-500">Please wait while we sync your GitHub projects with your professional vault.</p>
        </div>
      </div>
    </div>
  );
}

export default function GitHubCallbackPage() {
  return (
    <Suspense fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
        </div>
    }>
      <GitHubCallbackContent />
    </Suspense>
  );
}
