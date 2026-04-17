"use client";

import { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Download, 
  Star,
  ExternalLink,
  Upload,
  Loader2,
  FileSpreadsheet
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { importStudents } from "@/actions/institute";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

/* ─── Helpers ─── */

function ImportModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    try {
      const text = await file.text();
      const lines = text.split("\n").map(l => l.split(","));
      const headers = lines[0].map(h => h.trim().toLowerCase());
      
      const students = lines.slice(1).filter(l => l.length > 1).map(row => {
        const item = {};
        row.forEach((cell, i) => {
          const header = headers[i];
          if (header === "name") item.name = cell.trim();
          if (header === "email") item.email = cell.trim();
          if (header === "roll no" || header === "rollno") item.rollNo = cell.trim();
          if (header === "course") item.course = cell.trim();
          if (header === "branch") item.branch = cell.trim();
        });
        return item;
      }).filter(s => s.email && s.name);

      if (students.length === 0) throw new Error("No valid student data found in CSV");

      await importStudents(students);
      toast.success(`Successfully imported ${students.length} students`);
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error.message || "Failed to import students");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-10 border-slate-200 gap-2 font-semibold text-slate-700">
           <Upload className="w-4 h-4" />
           Import CSV
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Import Students</DialogTitle>
          <DialogDescription>
            Upload a CSV file with student details. Required columns: Name, Email. Optional: Roll No, Course, Branch.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50 gap-4 mt-4">
           <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
              <FileSpreadsheet className="w-6 h-6" />
           </div>
           <input 
             type="file" 
             accept=".csv" 
             className="hidden" 
             id="csv-upload" 
             disabled={loading}
             onChange={handleFileUpload}
           />
           <label 
             htmlFor="csv-upload"
             className={`px-6 py-3 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 shadow-sm cursor-pointer hover:bg-slate-50 transition-colors ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
           >
             {loading ? <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> : null}
             {loading ? "Processing..." : "Choose CSV File"}
           </label>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StarRating({ rating }) {
  return (
    <div className="flex items-center justify-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`w-3.5 h-3.5 ${
            s <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

function StatusPill({ status }) {
  if (!status) return <span className="text-xs text-muted-foreground">—</span>;
  const s = status.toLowerCase();
  
  const map = {
    placed: "bg-blue-600 text-white",
    accepted: "bg-blue-600 text-white",
    offered: "bg-indigo-500 text-white",
    interviewing: "bg-slate-100 text-slate-700 border border-slate-200",
    applied: "bg-emerald-50 text-emerald-700 border border-emerald-100",
    "not applied": "bg-slate-50 text-slate-500 border border-slate-100",
  };

  const label = s.charAt(0).toUpperCase() + s.slice(1);
  const colorClass = map[s] || "bg-slate-50 text-slate-500";

  return (
    <span className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shadow-sm ${colorClass}`}>
      {label}
    </span>
  );
}

function PScoreBadge({ score }) {
  const n = Number(score || 0);
  const colorClass = n >= 85 ? "text-emerald-600" : n >= 70 ? "text-blue-600" : n >= 50 ? "text-amber-600" : "text-red-500";
  return <span className={`font-bold text-base ${colorClass}`}>{n}%</span>;
}

/* ─── Main Component ─── */

export default function StudentsTable({ students = [] }) {
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");

  // Derive filter options
  const courses = useMemo(() => ["all", ...new Set(students.map(s => s.course).filter(Boolean))], [students]);
  const branches = useMemo(() => ["all", ...new Set(students.map(s => s.branch).filter(Boolean))], [students]);

  // Filtering Logic
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchesSearch = 
        s.name?.toLowerCase().includes(search.toLowerCase()) || 
        s.rollNo?.toLowerCase().includes(search.toLowerCase());
      const matchesCourse = courseFilter === "all" || s.course === courseFilter;
      const matchesBranch = branchFilter === "all" || s.branch === branchFilter;
      return matchesSearch && matchesCourse && matchesBranch;
    });
  }, [students, search, courseFilter, branchFilter]);

  const handleExport = () => {
    // Simple CSV export
    const headers = ["Student,Roll No,Course,Branch,P-Score,Voice Score,Status\n"];
    const rows = filteredStudents.map(s => 
      `${s.name},${s.rollNo},${s.course},${s.branch},${s.pScore}%,${s.voiceScore}%,${s.status}`
    );
    const blob = new Blob([headers + rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `students_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* ── Filter Bar ── */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-100">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search students by name or roll number..."
            className="pl-10 h-10 bg-slate-50 border-slate-200 focus:bg-white transition-all rounded-lg"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <ImportModal />

          <Select value={courseFilter} onValueChange={setCourseFilter}>
            <SelectTrigger className="w-full md:w-36 h-10 border-slate-200 bg-slate-50">
              <SelectValue placeholder="All Courses" />
            </SelectTrigger>
            <SelectContent>
              {courses.map(c => (
                <SelectItem key={c} value={c} className="capitalize">
                  {c === "all" ? "All Courses" : c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={branchFilter} onValueChange={setBranchFilter}>
            <SelectTrigger className="w-full md:w-36 h-10 border-slate-200 bg-slate-50">
              <SelectValue placeholder="All Branches" />
            </SelectTrigger>
            <SelectContent>
              {branches.map(b => (
                <SelectItem key={b} value={b} className="capitalize">
                  {b === "all" ? "All Branches" : b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button 
            variant="outline" 
            className="h-10 border-slate-200 gap-2 font-semibold text-slate-700"
            onClick={handleExport}
          >
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </div>

      {/* ── Table ── */}
      <Card className="border-slate-100 overflow-hidden shadow-md">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/80">
                <TableRow className="hover:bg-transparent border-slate-100">
                  <TableHead className="font-bold text-slate-600 h-12">Student</TableHead>
                  <TableHead className="font-bold text-slate-600 h-12">Roll No</TableHead>
                  <TableHead className="font-bold text-slate-600 h-12">Course</TableHead>
                  <TableHead className="font-bold text-slate-600 h-12">Branch</TableHead>
                  <TableHead className="font-bold text-slate-600 h-12 text-center">P-Score</TableHead>
                  <TableHead className="font-bold text-slate-600 h-12">Badges</TableHead>
                  <TableHead className="font-bold text-slate-600 h-12 text-center">Voice Score</TableHead>
                  <TableHead className="font-bold text-slate-600 h-12 text-center">STAR</TableHead>
                  <TableHead className="font-bold text-slate-600 h-12 text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((s) => (
                  <TableRow key={s.id} className="border-slate-50 hover:bg-slate-50/50 transition-colors group">
                    <TableCell>
                       <div className="font-bold text-slate-900 group-hover:text-primary transition-colors cursor-pointer flex items-center gap-2">
                         {s.name}
                         <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                       </div>
                    </TableCell>
                    <TableCell className="text-slate-500 font-mono text-sm">{s.rollNo}</TableCell>
                    <TableCell className="text-slate-700 font-medium">{s.course}</TableCell>
                    <TableCell>
                       <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-0 font-bold hover:bg-slate-200">
                         {s.branch}
                       </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <PScoreBadge score={s.pScore} />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5 max-w-[150px]">
                        {s.badges.map((badge, i) => (
                          <span key={i} className="px-2 py-0.5 bg-slate-100 text-[10px] font-bold text-slate-500 rounded border border-slate-200 uppercase tracking-tighter">
                            {badge}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-semibold text-slate-700">
                      {s.voiceScore}%
                    </TableCell>
                    <TableCell className="text-center">
                      <StarRating rating={s.star} />
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusPill status={s.status} />
                    </TableCell>
                  </TableRow>
                ))}

                {filteredStudents.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center text-slate-400">
                         <Search className="w-10 h-10 mb-2 opacity-20" />
                         <p className="font-medium text-lg text-slate-500">No students found</p>
                         <p className="text-sm">Try adjusting your search or filters</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
