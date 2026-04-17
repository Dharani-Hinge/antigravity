"use client";

import { useState } from "react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, CalendarDays, MapPin, Building2, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createCampusEvent } from "@/actions/institute";
import { toast } from "sonner";

/* ─── Helpers ─── */

const EVENT_COLORS = {
  Placement: "bg-blue-500 text-white",
  Training: "bg-slate-100 text-slate-700 hover:bg-slate-200 border-none",
  Event: "bg-slate-100 text-slate-700 hover:bg-slate-200 border-none",
  Workshop: "bg-slate-100 text-slate-700 hover:bg-slate-200 border-none",
};

function EventCard({ event }) {
  const colorClass = EVENT_COLORS[event.type] || EVENT_COLORS.Event;
  const isPlacement = event.type === "Placement";

  return (
    <Card className="border border-slate-100 shadow-sm hover:shadow-md transition-all bg-white relative overflow-hidden group">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <Badge className={`rounded-full px-4 py-1 font-bold text-[11px] ${colorClass}`}>
            {event.type}
          </Badge>
          <div className="flex items-center text-slate-400 gap-1.5 text-xs font-mono tracking-tight">
            <CalendarDays className="w-3.5 h-3.5" />
            {format(new Date(event.date), "MMM d, yyyy")}
          </div>
        </div>

        <h3 className="text-base font-black text-slate-900 mb-2 truncate group-hover:text-primary transition-colors">
          {event.title}
        </h3>
        
        {event.company && (
          <div className="flex items-center gap-1.5 text-slate-500 text-sm font-medium">
            <MapPin className="w-4 h-4 text-slate-400" />
            {event.company}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ─── Main Component ─── */

export default function EventsView({ initialEvents }) {
  const [events, setEvents] = useState(initialEvents || []);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const [formData, setFormData] = useState({
    title: "",
    eventType: "Placement",
    eventDate: "",
    company: ""
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.eventDate) return toast.error("Please fill required fields.");

    setIsSubmitting(true);
    try {
      const res = await createCampusEvent({
        ...formData,
        eventDate: new Date(formData.eventDate).toISOString()
      });

      if (res.success) {
        toast.success("Event created successfully");
        setEvents((prev) => [...prev, res.event].sort((a, b) => new Date(a.date) - new Date(b.date)));
        setIsDialogOpen(false);
        setFormData({ title: "", eventType: "Placement", eventDate: "", company: "" });
        router.refresh();
      } else {
        toast.error("Failed to create event");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-sm font-bold text-slate-500 tracking-tight">
          {events.length} upcoming {events.length === 1 ? "event" : "events"}
        </p>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 text-white font-bold rounded-lg px-6 shadow-sm flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Event
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] p-6 rounded-2xl border-slate-100">
            <DialogHeader className="mb-4">
              <DialogTitle className="text-xl font-black text-slate-900 tracking-tight">Create New Event</DialogTitle>
              <DialogDescription className="text-sm text-slate-500">
                Add a new campus drive, training batch, or workshop for your students.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-xs font-bold uppercase text-slate-600">Event Title <span className="text-red-500">*</span></Label>
                <Input 
                  id="title" 
                  value={formData.title} 
                  onChange={(e) => setFormData({...formData, title: e.target.value})} 
                  placeholder="e.g. Google On-Campus Drive" 
                  className="h-11 bg-slate-50 border-slate-200"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="type" className="text-xs font-bold uppercase text-slate-600">Event Type</Label>
                    <Select value={formData.eventType} onValueChange={(val) => setFormData({...formData, eventType: val})}>
                        <SelectTrigger id="type" className="h-11 bg-slate-50 border-slate-200">
                            <SelectValue placeholder="Select Type" />
                        </SelectTrigger>
                        <SelectContent className="border-slate-100 rounded-xl shadow-lg">
                            <SelectItem value="Placement" className="font-medium cursor-pointer">Placement</SelectItem>
                            <SelectItem value="Training" className="font-medium cursor-pointer">Training</SelectItem>
                            <SelectItem value="Event" className="font-medium cursor-pointer">Event</SelectItem>
                            <SelectItem value="Workshop" className="font-medium cursor-pointer">Workshop</SelectItem>
                        </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date" className="text-xs font-bold uppercase text-slate-600">Date <span className="text-red-500">*</span></Label>
                    <Input 
                      id="date" 
                      type="date"
                      value={formData.eventDate} 
                      onChange={(e) => setFormData({...formData, eventDate: e.target.value})} 
                      className="h-11 bg-slate-50 border-slate-200"
                      required
                    />
                  </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="company" className="text-xs font-bold uppercase text-slate-600">Company/Location (Optional)</Label>
                <Input 
                  id="company" 
                  value={formData.company} 
                  onChange={(e) => setFormData({...formData, company: e.target.value})} 
                  placeholder="e.g. Microsoft" 
                  className="h-11 bg-slate-50 border-slate-200"
                />
              </div>
              <Button type="submit" disabled={isSubmitting} className="w-full h-11 bg-primary hover:bg-primary/90 font-bold rounded-lg shadow-sm">
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Save Event"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        {events.map((evt) => (
          <EventCard key={evt.id} event={evt} />
        ))}
      </div>

      {events.length === 0 && (
          <div className="py-20 flex flex-col items-center justify-center text-center border-2 border-dashed border-slate-100 rounded-2xl bg-slate-50/50">
              <CalendarDays className="w-12 h-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-black text-slate-800">No events scheduled</h3>
              <p className="text-sm text-slate-500 max-w-sm mt-2">Create upcoming placement drives and workshops to display them to your students.</p>
          </div>
      )}
    </div>
  );
}
