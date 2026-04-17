import React, { Suspense } from "react";
import { auth } from "@/auth";
import AppShell from "../_components/app-shell";

const PortfolioSkeleton = () => (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 fixed inset-0 z-[200]">
        <style dangerouslySetInnerHTML={{__html: `header.fixed, header { display: none !important; }`}} />
        {/* Sidebar */}
        <aside className="w-64 bg-[#162032] flex-shrink-0 h-full flex flex-col border-r border-[#1e293b]">
            <div className="h-16 flex items-center px-6 border-b border-[#1e293b]">
                <div className="h-8 w-36 bg-slate-700/50 rounded-md animate-pulse" />
            </div>
            <div className="flex-1 py-6 space-y-6 px-4">
                {[1, 3, 1].map((count, si) => (
                    <div key={si}>
                        <div className="h-2.5 w-20 bg-slate-700/40 rounded mb-3 ml-2" />
                        {Array.from({ length: count }).map((_, i) => (
                            <div key={i} className="flex items-center gap-3 px-2 py-2.5 mb-0.5">
                                <div className="h-5 w-5 bg-slate-700/40 rounded animate-pulse" />
                                <div className="h-3 bg-slate-700/40 rounded animate-pulse flex-1" />
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </aside>
        {/* Main */}
        <main className="flex-1 flex flex-col h-full bg-[#f8fafc]">
            <div className="h-16 flex items-center justify-end px-8 border-b border-slate-200 bg-white shadow-sm">
                <div className="h-9 w-9 rounded-full bg-slate-200 animate-pulse" />
            </div>
            <div className="flex-1 p-8 space-y-6">
                <div className="h-10 w-64 bg-slate-200 rounded-2xl animate-pulse" />
                <div className="h-4 w-96 bg-slate-100 rounded animate-pulse" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-[400px] w-full rounded-3xl bg-slate-200/50 animate-pulse" />
                    ))}
                </div>
            </div>
        </main>
    </div>
);

const PortfolioShellWrapper = async ({ children }) => {
    const session = await auth();
    return (
        <AppShell user={session?.user}>
            {children}
        </AppShell>
    );
};

const Layout = ({ children }) => {
    return (
        <Suspense fallback={<PortfolioSkeleton />}>
            <PortfolioShellWrapper>{children}</PortfolioShellWrapper>
        </Suspense>
    );
};

export default Layout;
