'use client'

import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Bell } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from 'sonner';

import { getJoinRequests, handleJoinRequest } from '@/actions/institute';

export function NotificationsMenu({ user }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchRequests = async () => {
    try {
      const data = await getJoinRequests();
      setRequests(data);
    } catch (err) {
      console.error("Failed to fetch join requests", err);
    }
  };

  useEffect(() => {
    if (user?.role === 'INSTITUTE_ADMIN') {
      fetchRequests();
      const interval = setInterval(fetchRequests, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleAction = async (id, action) => {
    setLoading(true);
    try {
      await handleJoinRequest(id, action);
      toast.success(`Request ${action}d successfully`);
      setRequests(requests.filter(r => r.id !== id));
    } catch (err) {
      toast.error(err.message || `Error ${action}ing request.`);
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'INSTITUTE_ADMIN') return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative text-slate-300 hover:text-white">
          <Bell className="h-5 w-5" />
          {requests.length > 0 && (
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-h-[400px] overflow-y-auto">
        <div className="p-2 font-bold border-b">Notifications</div>
        {requests.length === 0 ? (
          <div className="p-4 text-center text-sm text-gray-500">No new notifications</div>
        ) : (
          requests.map(req => (
            <div key={req.id} className="p-3 border-b last:border-0 flex flex-col gap-2">
              <div className="text-sm">
                <strong>{req.studentName || 'Unknown'}</strong> ({req.studentEmail}) wants to join.
              </div>
              <div className="flex gap-2 mt-2">
                <Button size="sm" onClick={() => handleAction(req.id, 'approve')} disabled={loading}>Approve</Button>
                <Button size="sm" variant="outline" onClick={() => handleAction(req.id, 'reject')} disabled={loading}>Reject</Button>
              </div>
            </div>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
