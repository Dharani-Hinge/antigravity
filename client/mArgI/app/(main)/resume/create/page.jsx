"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import { resumeTitleSchema } from "@/lib/validations";

export default function CreateResumePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateId = searchParams.get("template") || "professional";

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(resumeTitleSchema),
  });

  const onSubmit = async (data) => {
    const title = encodeURIComponent(data.title);
    router.push(`/resume/new?initialTitle=${title}&template=${templateId}`);
  };

  return (
    <div className="container mx-auto py-10 max-w-lg px-4">
      <Card className="border-border/50 shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold gradient-title">Create New Resume</CardTitle>
          <CardDescription>
            Give your resume a name to get started. You can change this later.
          </CardDescription>
        </CardHeader>
        <CardContent>


          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="title" className="text-sm font-medium">Resume Title</label>
              <Input
                id="title"
                placeholder="e.g., Software Engineer Resume"
                {...register("title")}
                className={errors.title ? "border-red-500" : ""}
              />
              {errors.title && (
                <p className="text-sm text-red-500">{errors.title.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full">
              Create Resume
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
