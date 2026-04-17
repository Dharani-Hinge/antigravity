import { getCommunicationStats } from "@/actions/institute";
import CommunicationView from "./_components/communication-view";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function CommunicationPage() {
    const data = await getCommunicationStats();

    if (!data) {
        return (
            <div className="flex items-center justify-center h-64">
                <p className="text-slate-500">Failed to load communication data. Please ensure you are authorized.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Communication Hub</h1>
                <p className="text-slate-500 mt-1">Manage contacts and initiate communication across your network.</p>
            </div>
            
            <CommunicationView data={data} />
        </div>
    );
}
