"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Lightbulb, MessageCircle, ChevronRight, Brain } from "lucide-react";
import QuizList from "./quiz-list";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function InterviewView({ assessments, user, type }) {
  // Filter assessments if type is provided
  const filteredAssessments = type 
    ? assessments.filter(a => a.category === type)
    : assessments;

  const title = type ? `${type} Mastery` : "Interview Mastery";
  const description = type 
    ? `Track your ${type.toLowerCase()} progress and review past performance.`
    : "Track your progress, review past performance, and master the art of the interview.";

  return (
    <div className="container mx-auto space-y-8 py-8 pb-32">
      <div className="flex flex-col space-y-2">
        <h1 className="font-bold gradient-title leading-tight">
          {title}
        </h1>
        <p className="text-muted-foreground">
          {description}
        </p>
      </div>



      <div className="grid gap-8 md:grid-cols-3">
        {/* Left Column: Recent Assessments */}
        <div className="md:col-span-2 space-y-6">
           <div className="flex items-center justify-between">
              <h2 className="font-bold">Recent {type || ""} Assessments</h2>
           </div>
           <QuizList 
             assessments={filteredAssessments} 
             user={user} 
             defaultType={type} 
           />
        </div>

        {/* Right Column: Preparation Guides */}
        <div className="md:col-span-1 space-y-6">
           <h2 className="font-bold">Preparation Guides</h2>
           <div className="space-y-4">
              <GuideCard 
                title="The STAR Method" 
                description="Master behavioral questions with Situation, Task, Action, Result."
                icon={<BookOpen className="w-5 h-5 text-primary" />}
              />
              <GuideCard 
                title="Body Language" 
                description="Tips for maintaining confidence and engagement during video calls."
                icon={<Lightbulb className="w-5 h-5 text-yellow-500" />}
              />
              <GuideCard 
                title="Common Questions" 
                description="Prepare for 'Tell me about yourself' and other classics."
                icon={<MessageCircle className="w-5 h-5 text-blue-500" />}
              />
           </div>
        </div>
      </div>
    </div>
  );
}

function GuideCard({ title, description, icon }) {
  return (
    <Card className="hover:bg-muted/50 transition-colors cursor-pointer border-primary/10">
      <CardHeader className="flex flex-row items-start gap-4 pb-2">
        <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
          {icon}
        </div>
        <div>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        </div>
      </CardHeader>
    </Card>
  );
}
