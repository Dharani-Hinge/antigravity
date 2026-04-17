import React, { Suspense } from "react";

const DashboardSkeleton = () => (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 fixed inset-0 z-[200]">
        <style dangerouslySetInnerHTML={{__html: `header.fixed, header { display: none !important; }`}} />
        {/* Sidebar skeleton */}
        <aside className="w-64 bg-[#162032] flex-shrink-0 h-full flex flex-col border-r border-[#1e293b]">
            <div className="h-16 flex items-center px-6 border-b border-[#1e293b]">
                <div className="h-8 w-36 bg-slate-700/50 rounded-md animate-pulse" />
            </div>
            <div className="flex-1 py-6 space-y-6 px-4">
                {[3, 4, 4].map((count, si) => (
                    <div key={si}>
                        <div className="h-2.5 w-20 bg-slate-700/40 rounded mb-3 ml-2" />
                        {Array.from({ length: count }).map((_, i) => (
                            <div key={i} className="flex items-center gap-3 px-2 py-2.5 mb-0.5 rounded-lg">
                                <div className="h-5 w-5 bg-slate-700/40 rounded animate-pulse" />
                                <div className="h-3 bg-slate-700/40 rounded animate-pulse flex-1" />
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </aside>

        {/* Main content skeleton */}
        <main className="flex-1 flex flex-col h-full bg-[#f8fafc]">
            {/* Topbar */}
            <div className="h-16 flex items-center justify-end px-8 border-b border-slate-200 bg-white shadow-sm">
                <div className="h-9 w-9 rounded-full bg-slate-200 animate-pulse" />
            </div>

            <div className="flex-1 p-8 lg:p-10 overflow-hidden">
                <div className="max-w-6xl mx-auto space-y-8">
                    {/* Heading */}
                    <div className="space-y-2">
                        <div className="h-8 w-72 bg-slate-200 rounded animate-pulse" />
                        <div className="h-4 w-52 bg-slate-100 rounded animate-pulse" />
                    </div>

                    {/* Stats grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="bg-white rounded-xl border border-slate-200/60 shadow-sm p-5">
                                <div className="flex justify-between mb-4">
                                    <div className="h-2.5 w-20 bg-slate-100 rounded animate-pulse" />
                                    <div className="h-7 w-7 rounded-full bg-slate-100 animate-pulse" />
                                </div>
                                <div className="h-9 w-20 bg-slate-200 rounded animate-pulse mb-2" />
                                <div className="h-2.5 w-28 bg-slate-100 rounded animate-pulse" />
                            </div>
                        ))}
                    </div>

                    {/* Bottom grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_0.8fr] gap-6">
                        <div className="bg-white rounded-xl border border-slate-200/60 shadow-sm p-6 space-y-6">
                            <div className="h-5 w-28 bg-slate-200 rounded animate-pulse" />
                            {[80, 65, 55, 75, 50].map((w, i) => (
                                <div key={i} className="space-y-2.5">
                                    <div className="flex justify-between">
                                        <div className="h-3 w-32 bg-slate-100 rounded animate-pulse" />
                                        <div className="h-3 w-10 bg-slate-100 rounded animate-pulse" />
                                    </div>
                                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-slate-200 rounded-full animate-pulse" style={{ width: w + '%' }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="bg-white rounded-xl border border-slate-200/60 shadow-sm p-6 space-y-4">
                            <div className="h-5 w-40 bg-slate-200 rounded animate-pulse" />
                            {[1, 2, 3].map(i => (
                                <div key={i} className="p-4 rounded-xl border border-slate-100 flex justify-between">
                                    <div className="space-y-2">
                                        <div className="h-3.5 w-24 bg-slate-200 rounded animate-pulse" />
                                        <div className="h-3 w-16 bg-slate-100 rounded animate-pulse" />
                                    </div>
                                    <div className="space-y-2 text-right">
                                        <div className="h-3 w-24 bg-slate-100 rounded animate-pulse" />
                                        <div className="h-3 w-16 bg-slate-100 rounded animate-pulse" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </main>
    </div>
);

const Layout = ({ children }) => {
    return (
        <Suspense fallback={<DashboardSkeleton />}>
            {children}
        </Suspense>
    );
};

export default Layout;
