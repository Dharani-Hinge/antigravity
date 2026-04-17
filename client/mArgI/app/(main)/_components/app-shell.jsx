"use client";

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    FileText,
    Code,
    Briefcase,
    PenBox,
    Brain,
    BookOpen,
    Menu,
    X,
    ChevronLeft,
    Bell,
    Users,
    CalendarDays,
    Library,
    LineChart,
    MessageCircle,
    Settings,
    Video,
    GraduationCap,
    Mic,
} from 'lucide-react';
import { UserMenu } from '@/components/user-menu';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/* ─── Sidebar sub-components ─── */
const SidebarItem = ({ icon: Icon, label, href }) => {
    const pathname = usePathname();
    const active = pathname === href || pathname.startsWith(href + '/');
    return (
        <Link href={href} className={"flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg transition-colors " + (active ? 'bg-slate-800/80 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/40')}>
            <Icon className={"w-5 h-5 " + (active ? 'text-white' : 'text-slate-400')} />
            <span className="text-sm font-medium">{label}</span>
        </Link>
    );
};

const SidebarSection = ({ title, children }) => (
    <div className="mb-6">
        {title ? <h3 className="px-6 text-[11px] font-bold text-slate-500 mb-3 uppercase tracking-wider">{title}</h3> : null}
        <div className="space-y-0.5">{children}</div>
    </div>
);

/* ─── Notification bell (institute admin only) ─── */
function NotificationsMenu({ user }) {
    const [requests, setRequests] = React.useState([]);

    const fetchRequests = async () => {
        try {
            const res = await fetch('/api/v1/institute/requests');
            if (res.ok) setRequests(await res.json());
        } catch {}
    };

    React.useEffect(() => {
        if (user?.role === 'INSTITUTE_ADMIN') {
            fetchRequests();
            const id = setInterval(fetchRequests, 30000);
            return () => clearInterval(id);
        }
    }, [user]);

    const handleAction = async (reqId, action) => {
        const res = await fetch(`/api/v1/institute/requests/${reqId}/${action}`, { method: 'POST' });
        if (res.ok) setRequests(prev => prev.filter(r => r.id !== reqId));
    };

    if (user?.role !== 'INSTITUTE_ADMIN') return null;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="relative p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors outline-none focus:ring-2 focus:ring-primary/20">
                    <Bell className="h-5 w-5" />
                    {requests.length > 0 && (
                        <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500" />
                    )}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
                <div className="p-3 font-semibold border-b text-sm">
                    Join Requests{' '}
                    {requests.length > 0 && (
                        <span className="ml-1 text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">{requests.length}</span>
                    )}
                </div>
                {requests.length === 0 ? (
                    <p className="p-4 text-center text-sm text-slate-400">No pending requests</p>
                ) : (
                    requests.map(req => (
                        <div key={req.id} className="p-3 border-b last:border-0 hover:bg-slate-50/50">
                            <p className="text-sm font-medium">{req.studentName || 'Unknown'}</p>
                            <p className="text-xs text-slate-500 mb-2">{req.studentEmail}</p>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handleAction(req.id, 'approve')}
                                    className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                                >
                                    Approve
                                </button>
                                <button
                                    onClick={() => handleAction(req.id, 'reject')}
                                    className="px-3 py-1 text-xs bg-slate-200 text-slate-700 rounded hover:bg-slate-300 transition-colors"
                                >
                                    Reject
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

/* ─── AppShell ─── */
const AppShell = ({ user, children }) => {
    const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
    const isInstituteAdmin = user?.role === "INSTITUTE_ADMIN";

    useEffect(() => {
        document.body.classList.add('dashboard-layout');
        return () => document.body.classList.remove('dashboard-layout');
    }, []);

    return (
        <div className="flex h-screen w-full overflow-hidden bg-slate-50 fixed inset-0 z-[100]">
            <style dangerouslySetInnerHTML={{__html: `
                header.fixed, nav.fixed, footer, footer.bg-muted\\/30 { display: none !important; }
                body { overflow: hidden !important; }
            `}} />

            {/* Sidebar */}
            <aside className={`fixed lg:static inset-y-0 left-0 z-50 transform ${isSidebarOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0 lg:w-0"} transition-all duration-300 ease-in-out bg-[#162032] flex-shrink-0 h-full flex flex-col border-r border-[#1e293b] overflow-hidden`}>
                <div className="h-16 flex items-center justify-between px-4 border-b border-[#1e293b] bg-white/10 shrink-0">
                    <img src='/logo.png' alt='Gradvaly Logo' className='h-12 w-auto object-contain' style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.4))' }} />
                    <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-slate-400 hover:text-white">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto py-6 min-w-[16rem]">
                    {/* Render nothing in the sidebar for institute admins */}
                    {isInstituteAdmin ? (
                        <>
                            <SidebarSection title="MAIN">
                                <SidebarItem icon={LayoutDashboard} label="Overview" href="/admin-dashboard" />
                                <SidebarItem icon={Users} label="Students" href="/admin-dashboard/students" />
                                <SidebarItem icon={BookOpen} label="Learning & Skills" href="/admin-dashboard/learning" />
                                <SidebarItem icon={Video} label="Interviews" href="/admin-dashboard/interviews" />
                                <SidebarItem icon={Briefcase} label="Hiring Pipeline" href="/admin-dashboard/hiring" />
                                <SidebarItem icon={CalendarDays} label="Campus Events" href="/admin-dashboard/events" />
                            </SidebarSection>
                            
                            <SidebarSection title="MANAGEMENT">
                                <SidebarItem icon={GraduationCap} label="Academics" href="/admin-dashboard/academics" />
                                <SidebarItem icon={LineChart} label="Reports" href="/admin-dashboard/reports" />
                                <SidebarItem icon={MessageCircle} label="Communication" href="/admin-dashboard/communication" />
                                <SidebarItem icon={Settings} label="Control Center" href="/admin-dashboard/control-center" />
                            </SidebarSection>
                        </>
                    ) : (
                        <>
                            <SidebarSection title="">
                                <SidebarItem icon={LayoutDashboard} label="Dashboard" href="/dashboard" />
                                <SidebarItem icon={Code} label="Portfolio Vault" href="/portfolio-vault" />
                            </SidebarSection>
                            <SidebarSection title="Skills &amp; Analysis">
                                <SidebarItem icon={FileText} label="Resume Builder" href="/resume" />
                                <SidebarItem icon={PenBox} label="AI Cover Letter" href="/ai-cover-letter" />
                            </SidebarSection>
                            <SidebarSection title="Assessments">
                                <SidebarItem icon={Brain} label="Technical" href="/interview/technical" />
                                <SidebarItem icon={BookOpen} label="Aptitude" href="/interview/aptitude" />
                                <SidebarItem icon={Mic} label="Voice Interview" href="/interview/voice" />
                            </SidebarSection>
                            <SidebarSection title="Matching &amp; Placement">
                                <SidebarItem icon={Briefcase} label="Job Matching Engine" href="/jobs" />
                            </SidebarSection>
                        </>
                    )}
                </div>
            </aside>

            <main className="flex-1 flex flex-col h-full bg-[#f8fafc] w-full overflow-hidden relative">
                {/* Floating Toggle Button */}
                <button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="absolute top-4 left-1 z-[60] p-2 rounded-r-lg bg-primary text-white shadow-lg border border-primary/20 hover:bg-primary/90 hover:scale-105 transition-all duration-200"
                    title={isSidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
                >
                    {isSidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>

                <header className="h-16 flex items-center justify-end px-4 lg:px-8 border-b border-slate-200 bg-white shadow-sm shrink-0 gap-2">
                    <NotificationsMenu user={user} />
                    <UserMenu user={user} />
                </header>
                <div className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-10">
                    <div className="max-w-7xl mx-auto">
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AppShell;
