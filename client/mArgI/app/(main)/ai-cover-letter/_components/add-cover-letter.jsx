"use client";

import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useEffect, useState } from "react";


const AddCoverLetter = ({ canCreate = true }) => {
    const router = useRouter();

    const handleCreateClick = () => {
        router.push("/ai-cover-letter/new");
    };

    return (
        <div className="md:flex hidden">
             <Button 
                onClick={handleCreateClick}
                variant="outline" 
                className="gap-2 border-primary/20 hover:border-primary/50 text-foreground bg-primary/10 hover:bg-primary/20 shadow-lg shadow-primary/10"
            >
                <Plus className="h-4 w-4" />
                Create New
            </Button>
        </div>
    );
};

export const AddCoverLetterMobile = ({ canCreate = true }) => {
     const router = useRouter();

    const handleCreateClick = () => {
        router.push("/ai-cover-letter/new");
    };

    return (
        <Button 
            size="icon" 
            className="md:hidden"
            onClick={handleCreateClick}
        >
             <Plus className="h-4 w-4" />
        </Button>
    );
};

export default AddCoverLetter;
