import { getAcademicsStats } from "@/actions/institute";
import AcademicsView from "./_components/academics-view";
import { redirect } from "next/navigation";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AcademicsPage() {
    const data = await getAcademicsStats();

    if (!data) {
        // Fallback or error state handling
        return (
            <div className="flex items-center justify-center h-64">
                <p className="text-slate-500">Failed to load academics data. Please ensure you are authorized.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Academics Overview</h1>
                <p className="text-slate-500 mt-1">Monitor student projects, certifications, and faculty metrics.</p>
            </div>
            
            <AcademicsView data={data} />
        </div>
    );
}
