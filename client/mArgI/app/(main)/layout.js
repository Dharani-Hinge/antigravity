import React from "react";
import { checkUser } from "@/lib/checkUser";
import { redirect } from "next/navigation";

const MainLayout = async ({ children }) => {
    const user = await checkUser();

    if (!user) {
        redirect("/sign-in");
    }

    return (
        <div className="relative min-h-screen w-full overflow-hidden bg-background">
            {/* Same global background scheme as the landing page */}
            <div className="fixed inset-0 bg-gradient-to-br from-primary/[0.02] via-transparent to-secondary/[0.02] blur-3xl z-0 pointer-events-none" />
            <div className="fixed top-[15%] left-[-5%] w-[600px] h-[140px] bg-primary/[0.08] rotate-12 blur-3xl rounded-full z-0 pointer-events-none" />
            <div className="fixed top-[70%] right-[-0%] w-[500px] h-[120px] bg-secondary/[0.1] -rotate-15 blur-3xl rounded-full z-0 pointer-events-none" />
            <div className="fixed bottom-[5%] left-[10%] w-[300px] h-[80px] bg-primary/[0.08] -rotate-8 blur-[20px] rounded-full z-0 pointer-events-none" />
            
            <div className="relative z-10 container mx-auto mt-24 mb-20 px-4">
                {children}
            </div>
        </div>
    );
};

export default MainLayout;