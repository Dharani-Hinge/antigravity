"use client";

import { ExternalLink, Trash2, Calendar, Folder } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { format } from "date-fns";

export function ProjectCard({ project, onDelete }) {
  return (
    <Card className="group hover:shadow-xl transition-all duration-300 border-slate-200/60 bg-white/50 backdrop-blur-sm overflow-hidden flex flex-col h-full">
      <CardHeader className="pb-3 px-6 pt-6">
        <div className="flex justify-between items-start mb-2">
          <Badge variant="secondary" className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100/80 text-slate-600 border-none uppercase tracking-wider">
            {project.category || "Web App"}
          </Badge>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50"
              onClick={() => onDelete(project.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <CardTitle className="text-xl font-bold text-slate-800 line-clamp-1 group-hover:text-primary transition-colors duration-200">
          {project.name}
        </CardTitle>
        <CardDescription className="text-slate-500 text-xs flex items-center gap-1.5 mt-1">
          <Calendar className="h-3 w-3" />
          {format(new Date(project.createdAt), "MMM d, yyyy")}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-6 py-0 flex-grow">
        <p className="text-slate-600 text-sm leading-relaxed line-clamp-2 mb-4">
          {project.description || "No description provided."}
        </p>
        <div className="flex flex-wrap gap-1.5 mt-auto">
          {project.techStack?.map((tech) => (
            <Badge
              key={tech}
              variant="outline"
              className="bg-primary/5 text-primary border-primary/20 text-[10px] font-medium px-2 py-0"
            >
              {tech}
            </Badge>
          ))}
        </div>
      </CardContent>

      <CardFooter className="px-6 pb-6 pt-4 mt-auto">
        <Button
          className="w-full bg-[#162032] hover:bg-[#1e293b] text-white shadow-md hover:shadow-lg transition-all duration-200"
          onClick={() => window.open(project.htmlUrl, "_blank")}
        >
          <ExternalLink className="mr-2 h-4 w-4" />
          View Repository
        </Button>
      </CardFooter>
    </Card>
  );
}
