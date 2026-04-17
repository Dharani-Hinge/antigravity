"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { getPortfolioProjects, deleteProjectFromVault } from "@/actions/portfolio";
import { ProjectCard } from "./_components/project-card";
import { AddProjectModal } from "./_components/add-project-modal";
import { Button } from "@/components/ui/button";
import { Plus, Github, FolderOpen, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";

export default function PortfolioVaultPage() {
  const { data: session } = useSession();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (session?.accessToken) {
      loadProjects();
    }
  }, [session?.accessToken]);

  const loadProjects = async () => {
    if (!session?.accessToken) return;
    setLoading(true);
    try {
      const data = await getPortfolioProjects(session.accessToken);
      setProjects(data);
    } catch (error) {
      console.error("[PORTFOLIO-LOAD] Error:", error);
      // Only toast if we actually had a session that failed
      if (session?.accessToken) {
        toast.error("Failed to load projects. Please refresh or sign in again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (projectId) => {
    if (!confirm("Are you sure you want to remove this project from your vault?")) return;
    
    try {
      await deleteProjectFromVault(session.accessToken, projectId);
      setProjects(projects.filter((p) => p.id !== projectId));
      toast.success("Project removed from vault");
    } catch (error) {
      toast.error("Failed to delete project");
    }
  };

  const filteredProjects = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="container mx-auto space-y-8 animate-in fade-in duration-500 max-w-6xl px-4 py-8">
      {/* Header Section with Glassmorphism */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white/60 backdrop-blur-md p-8 rounded-3xl border border-slate-200/50 shadow-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 -mr-10 -mt-10 w-40 h-40 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors duration-500" />
        
        <div className="space-y-2 relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#162032] rounded-2xl shadow-lg">
              <Github className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-800">
              Portfolio <span className="text-primary font-black">Vault</span>
            </h1>
          </div>
          <p className="text-slate-500 font-medium max-w-lg">
            Manage and showcase your professional projects imported directly from your GitHub repositories.
          </p>
        </div>

        <Button
          onClick={() => setIsModalOpen(true)}
          className="bg-[#162032] hover:bg-[#1e293b] text-white px-8 h-14 rounded-2xl text-lg font-bold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] flex items-center gap-2 group border-none"
        >
          <div className="bg-white/10 p-1 rounded-lg group-hover:rotate-90 transition-transform duration-300">
            <Plus className="h-5 w-5" />
          </div>
          Add Project
        </Button>
      </div>

      {/* Search and Filters Section */}
      <div className="relative group max-w-2xl">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-primary transition-colors duration-200" />
        <Input
          placeholder="Filter your projects by name or description..."
          className="pl-12 h-14 bg-white border-slate-200/60 rounded-2xl text-lg shadow-sm focus:ring-primary/10 focus:border-primary transition-all duration-200"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-12">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[400px] w-full rounded-3xl bg-slate-200/50 animate-pulse relative overflow-hidden">
               <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
            </div>
          ))}
        </div>
      ) : filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {filteredProjects.map((project, index) => (
            <div 
              key={project.id} 
              className="animate-in fade-in slide-in-from-bottom duration-500" 
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <ProjectCard project={project} onDelete={handleDelete} />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-8 bg-white/40 backdrop-blur-sm rounded-[40px] border-2 border-dashed border-slate-200/60 transition-colors hover:border-primary/20 group">
          <div className="bg-slate-100 p-8 rounded-[35px] shadow-inner group-hover:scale-110 transition-transform duration-500">
            <FolderOpen className="h-16 w-16 text-slate-300 group-hover:text-primary/40 transition-colors duration-500" />
          </div>
          <div className="space-y-3 max-w-sm px-6">
            <h3 className="text-2xl font-bold text-slate-800">Your Vault is Empty</h3>
            <p className="text-slate-500 text-lg leading-relaxed">
              Start building your professional portfolio by connecting your GitHub account.
            </p>
          </div>
          <Button
            variant="outline"
            className="rounded-2xl px-10 h-14 text-lg border-2 border-slate-200 hover:border-primary hover:bg-primary/5 transition-all text-slate-600 hover:text-primary font-bold shadow-sm"
            onClick={() => setIsModalOpen(true)}
          >
            Import Projects
          </Button>
        </div>
      )}

      <AddProjectModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSuccess={loadProjects}
      />

      <style jsx global>{`
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
}
