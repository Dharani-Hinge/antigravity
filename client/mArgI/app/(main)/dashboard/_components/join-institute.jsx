"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { GraduationCap } from "lucide-react";
import { joinInstitute } from "@/actions/institute";

export function JoinInstitute({ currentInstitute }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleJoin = async () => {
    setLoading(true);
    try {
      const data = await joinInstitute(code);
      toast.success(data.message || "Join request sent. Waiting for approval.");
    } catch (err) {
      toast.error(err.message || "Invalid code. Please check with your coordinator.");
    } finally {
      setLoading(false);
    }
  };


  if (currentInstitute) return null; // Hide if already joined

  return (
    <div className="bg-primary/5 border border-primary/20 p-6 rounded-xl flex flex-col md:flex-row items-center gap-4 justify-between">
      <div className="flex items-center gap-4">
        <div className="bg-primary/10 p-3 rounded-full">
          <GraduationCap className="text-primary w-6 h-6" />
        </div>
        <div>
          <h3 className="font-bold text-slate-900">Join your College/Coaching</h3>
          <p className="text-sm text-slate-500">Enter your institute code to share progress with mentors.</p>
        </div>
      </div>
      <div className="flex w-full md:w-auto gap-2">
        <Input 
          placeholder="Enter Institute Code" 
          value={code} 
          onChange={(e) => setCode(e.target.value)}
          className="bg-white"
        />
        <Button onClick={handleJoin} disabled={loading || !code}>
          {loading ? "Joining..." : "Join"}
        </Button>
      </div>
    </div>
  );
}