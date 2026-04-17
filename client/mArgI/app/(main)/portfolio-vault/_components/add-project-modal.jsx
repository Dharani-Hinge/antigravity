"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Github, Loader2, Search, PlusCircle, Check } from "lucide-react";
import { getGithubRepos, addProjectsToVault } from "@/actions/portfolio";
import { useSession, signIn } from "next-auth/react";
import { toast } from "sonner";

export function AddProjectModal({ open, onOpenChange, onSuccess }) {
  const { data: session, update: updateSession } = useSession();
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [checkingLink, setCheckingLink] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRepos, setSelectedRepos] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [effectiveGithubToken, setEffectiveGithubToken] = useState(session?.githubToken);

  useEffect(() => {
    if (session?.githubToken) {
      setEffectiveGithubToken(session.githubToken);
    }
  }, [session?.githubToken]);

  useEffect(() => {
    if (open) {
      if (effectiveGithubToken) {
        loadRepos();
      } else if (session?.accessToken) {
        checkBackendConnection();
      }
    }
  }, [open, effectiveGithubToken, session?.accessToken]);

  const checkBackendConnection = async () => {
    setCheckingLink(true);
    try {
      // We'll call user/me to see if githubToken is there in DB
      const response = await fetch("/api/v1/user/me", {
        headers: { "Authorization": `Bearer ${session.accessToken}` }
      });
      if (response.ok) {
        const userData = await response.json();
        if (userData.githubToken) {
          setEffectiveGithubToken(userData.githubToken);
          // Also sync it back to session for next time
          updateSession({ githubToken: userData.githubToken });
        }
      }
    } catch (error) {
      console.error("[MODAL] Failed to check backend status:", error);
    } finally {
      setCheckingLink(false);
    }
  };

  const loadRepos = async () => {
    setLoading(true);
    try {
      const data = await getGithubRepos(session.accessToken, effectiveGithubToken);
      setRepos(data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load GitHub repositories");
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    const githubId = process.env.NEXT_PUBLIC_GITHUB_ID || "Ov23liyqFG30rSJZY3gJ";
    if (!githubId) {
      toast.error("GitHub Client ID is not configured. Please check your .env file.");
      return;
    }

    setConnecting(true);
    try {
      const redirectUri = encodeURIComponent(window.location.origin + "/auth/github-callback");
      const scope = "repo,read:user,user:email";
      window.location.href = `https://github.com/login/oauth/authorize?client_id=${githubId}&scope=${scope}&redirect_uri=${redirectUri}`;
    } catch (error) {
      toast.error("Failed to initiate GitHub connection");
      setConnecting(false);
    }
  };

  const filteredRepos = repos.filter((repo) =>
    repo.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleRepo = (repo) => {
    if (selectedRepos.find((r) => r.id === repo.id)) {
      setSelectedRepos(selectedRepos.filter((r) => r.id !== repo.id));
    } else {
      setSelectedRepos([...selectedRepos, repo]);
    }
  };

  const handleAdd = async () => {
    if (selectedRepos.length === 0) return;
    setSubmitting(true);
    try {
      const projectsToAdd = selectedRepos.map((repo) => ({
        name: repo.name,
        description: repo.description,
        htmlUrl: repo.html_url,
        techStack: repo.language ? [repo.language] : [],
        repoId: repo.id.toString(),
        category: "Web App", // Default
      }));
      await addProjectsToVault(session.accessToken, projectsToAdd, session.githubToken);
      toast.success(`${selectedRepos.length} projects added to your vault!`);
      onSuccess();
      onOpenChange(false);
      setSelectedRepos([]);
    } catch (error) {
      toast.error("Failed to add projects");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] flex flex-col p-0 overflow-hidden border-none shadow-2xl rounded-2xl">
        <div className="bg-[#162032] p-8 text-white">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-white/10 rounded-lg">
                <Github className="h-6 w-6" />
              </div>
              <DialogTitle className="text-2xl font-bold tracking-tight">Connect Repository</DialogTitle>
            </div>
            <DialogDescription className="text-slate-300 text-sm">
              Link your GitHub projects to showcase them in your professional vault and get AI-powered insights.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 flex flex-col p-6 bg-slate-50/50 min-h-0">
          {!effectiveGithubToken ? (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-6">
              {checkingLink ? (
                <div className="flex flex-col items-center py-20 space-y-4">
                  <Loader2 className="h-10 w-10 animate-spin text-[#162032]" />
                  <p className="text-slate-500 font-medium">Verifying connection...</p>
                </div>
              ) : (
                <>
                  <div className="w-20 h-20 bg-white rounded-3xl shadow-sm border border-slate-200 flex items-center justify-center">
                    <Github className="h-10 w-10 text-slate-400" />
                  </div>
                  <div className="space-y-2 max-w-xs">
                    <h3 className="text-lg font-semibold text-slate-800">GitHub Not Connected</h3>
                    <p className="text-sm text-slate-500">Connect your GitHub account to instantly import your public repositories.</p>
                  </div>
                  <Button 
                    onClick={handleConnect} 
                    disabled={connecting}
                    className="bg-[#162032] hover:bg-[#1e293b] text-white px-8 h-12 rounded-xl text-md font-medium shadow-md transition-all duration-200"
                  >
                    {connecting ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Github className="mr-2 h-5 w-5" />}
                    Connect GitHub Now
                  </Button>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="relative mb-6 shrink-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search your repositories..."
                  className="pl-10 h-11 bg-white border-slate-200 rounded-xl focus:ring-primary/20 active:ring-primary/20"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar min-h-0">
                {loading ? (
                  <div className="flex flex-col items-center justify-center h-full py-20 space-y-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm text-slate-500 animate-pulse">Syncing with GitHub...</p>
                  </div>
                ) : filteredRepos.length > 0 ? (
                  <div className="space-y-2">
                    {filteredRepos.map((repo) => (
                      <div
                        key={repo.id}
                        className={`flex items-center space-x-4 p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                          selectedRepos.find((r) => r.id === repo.id)
                            ? "bg-primary/5 border-primary/30 shadow-sm"
                            : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm"
                        }`}
                        onClick={() => toggleRepo(repo)}
                      >
                        <Checkbox
                          checked={!!selectedRepos.find((r) => r.id === repo.id)}
                          onCheckedChange={() => toggleRepo(repo)}
                          className="h-5 w-5 rounded-md"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {repo.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {repo.description || "No description"}
                          </p>
                        </div>
                        {repo.language && (
                          <div className="px-2.5 py-1 bg-slate-100 rounded-full">
                            <span className="text-[10px] font-medium text-slate-600">
                              {repo.language}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full py-20 space-y-2">
                    <p className="text-slate-400 font-medium">No repositories found</p>
                    <p className="text-xs text-slate-400">Try searching for something else</p>
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-between px-1 shrink-0">
                <span className="text-xs font-medium text-slate-500">
                  {selectedRepos.length} {selectedRepos.length === 1 ? 'repository' : 'repositories'} selected
                </span>
                <div className="flex gap-3">
                  <Button variant="ghost" onClick={() => onOpenChange(false)} className="rounded-xl px-6">
                    Cancel
                  </Button>
                  <Button
                    onClick={handleAdd}
                    disabled={selectedRepos.length === 0 || submitting}
                    className="bg-[#162032] hover:bg-[#1e293b] text-white px-8 rounded-xl font-medium shadow-md transition-all duration-200"
                  >
                    {submitting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="mr-2 h-4 w-4" />
                    )}
                    Import Selected
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
