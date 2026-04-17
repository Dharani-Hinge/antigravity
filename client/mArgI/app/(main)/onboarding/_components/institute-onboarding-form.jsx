"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { instituteOnboardingSchema } from "@/lib/validations";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { registerInstitute } from "@/actions/institute";
import { useSession } from "next-auth/react";
import { Loader2 } from "lucide-react";

export default function InstituteOnboardingForm() {
    const [step, setStep] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();
    const { update, data: session } = useSession();

    const { register, handleSubmit, formState: { errors }, setValue, watch, trigger } = useForm({
        resolver: zodResolver(instituteOnboardingSchema),
        defaultValues: {
            name: "",
            institutionType: "",
            phone: "",
            adminEmail: session?.user?.email || "",
            country: "",
            state: "",
            city: "",
            fullAddress: "",
            adminName: session?.user?.name || "",
            adminMobile: "",
            adminDesignation: "",
            website: "",
            yearEstablished: undefined,
            studentCount: undefined,
            logoUrl: session?.user?.image || ""
        }
    });

    const onSubmit = async (values) => {
        setIsLoading(true);
        try {
            const result = await registerInstitute(values);
            if (result.success) {
                toast.success("Institution registered successfully!");
                await update({ onboarded: true });
                window.location.href = "/admin-dashboard";
            } else {
                toast.error(result.error);
            }
        } catch (error) {
            toast.error("Failed to register. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const nextStep = async () => {
        const isStep1Valid = await trigger([
            "name", "institutionType", "adminEmail", "phone", 
            "country", "state", "city", "fullAddress"
        ]);
        if (isStep1Valid) setStep(2);
    };

    const prevStep = () => {
        setStep(1);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 mt-6 border-t pt-6">
            <h3 className="text-xl font-semibold mb-4 text-primary">
                {step === 1 ? "Step 1: Institution Profile" : "Step 2: Primary Admin Details"}
            </h3>

            {step === 1 && (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="space-y-2">
                        <Label>Institution Name *</Label>
                        <Input placeholder="e.g. Harvard University" {...register("name")} />
                        {errors.name && <p className="text-red-500 text-sm">{errors.name.message}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Institution Type *</Label>
                            <Select onValueChange={(val) => setValue("institutionType", val)} value={watch("institutionType")}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="School">School</SelectItem>
                                    <SelectItem value="College">College</SelectItem>
                                    <SelectItem value="University">University</SelectItem>
                                    <SelectItem value="Training Institute">Training Institute</SelectItem>
                                    <SelectItem value="Corporate Training">Corporate Training</SelectItem>
                                    <SelectItem value="Coaching Center">Coaching Center</SelectItem>
                                </SelectContent>
                            </Select>
                            {errors.institutionType && <p className="text-red-500 text-sm">{errors.institutionType.message}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label>Official Email *</Label>
                            <Input type="email" placeholder="contact@institution.edu" {...register("adminEmail")} />
                            {errors.adminEmail && <p className="text-red-500 text-sm">{errors.adminEmail.message}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Phone Number *</Label>
                            <Input placeholder="+1 234 567 890" {...register("phone")} />
                            {errors.phone && <p className="text-red-500 text-sm">{errors.phone.message}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label>Website (Optional)</Label>
                            <Input placeholder="https://www.institution.edu" {...register("website")} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label>Country *</Label>
                            <Input placeholder="Country" {...register("country")} />
                            {errors.country && <p className="text-red-500 text-sm">{errors.country.message}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label>State/Province *</Label>
                            <Input placeholder="State" {...register("state")} />
                            {errors.state && <p className="text-red-500 text-sm">{errors.state.message}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label>City *</Label>
                            <Input placeholder="City" {...register("city")} />
                            {errors.city && <p className="text-red-500 text-sm">{errors.city.message}</p>}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Full Address *</Label>
                        <Input placeholder="123 Education Street..." {...register("fullAddress")} />
                        {errors.fullAddress && <p className="text-red-500 text-sm">{errors.fullAddress.message}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Year Established (Optional)</Label>
                            <Input type="number" placeholder="YYYY" {...register("yearEstablished")} />
                            {errors.yearEstablished && <p className="text-red-500 text-sm">{errors.yearEstablished.message}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label>Total Approx Student Count (Optional)</Label>
                            <Input type="number" placeholder="e.g. 5000" {...register("studentCount")} />
                            {errors.studentCount && <p className="text-red-500 text-sm">{errors.studentCount.message}</p>}
                        </div>
                    </div>

                    <div className="flex justify-end pt-4">
                        <Button type="button" onClick={nextStep} className="w-full sm:w-auto">Next: Admin Details</Button>
                    </div>
                </div>
            )}

            {step === 2 && (
                <div className="space-y-4 animate-in fade-in slide-in-from-right-8 duration-500">
                    <div className="space-y-2">
                        <Label>Admin Full Name *</Label>
                        <Input placeholder="John Doe" {...register("adminName")} />
                        {errors.adminName && <p className="text-red-500 text-sm">{errors.adminName.message}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Admin Mobile Number *</Label>
                            <Input placeholder="+1 987 654 321" {...register("adminMobile")} />
                            {errors.adminMobile && <p className="text-red-500 text-sm">{errors.adminMobile.message}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label>Admin Designation *</Label>
                            <Select onValueChange={(val) => setValue("adminDesignation", val)} value={watch("adminDesignation")}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Designation" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Principal">Principal</SelectItem>
                                    <SelectItem value="Director">Director</SelectItem>
                                    <SelectItem value="HOD">HOD</SelectItem>
                                    <SelectItem value="Coordinator">Coordinator</SelectItem>
                                    <SelectItem value="Faculty Admin">Faculty Admin</SelectItem>
                                    <SelectItem value="Operations Manager">Operations Manager</SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                            {errors.adminDesignation && <p className="text-red-500 text-sm">{errors.adminDesignation.message}</p>}
                        </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-4 pt-4">
                        <Button type="button" variant="outline" onClick={prevStep} disabled={isLoading}>Back</Button>
                        <Button type="submit" disabled={isLoading} className="w-full sm:w-auto">
                            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Registering...</> : "Register Institution"}
                        </Button>
                    </div>
                </div>
            )}
        </form>
    );
}
