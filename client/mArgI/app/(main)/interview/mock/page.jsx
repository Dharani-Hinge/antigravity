import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import Quiz from "../_component/quiz";

const MockInterviewPage = async ({ searchParams }) => {
  const { type } = await searchParams;

  return (
    <div className="min-h-screen flex flex-col gap-6 py-6 container mx-auto px-4">
      <Link href={type ? `/interview/${type.toLowerCase()}` : "/interview"}>
        <Button variant="link" className="gap-2 pl-0 text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to {type ? `${type} Mastery` : "Interview Preparation"}
        </Button>
      </Link>

      <div className="flex-1">
        <Quiz defaultType={type} />
      </div>
    </div>
  );
};

export default MockInterviewPage;