"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { onboardingSchema } from "@/lib/validations";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Camera, Building2, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import useFetch from "@/app/hooks/use-fetch";
import { updateUser, getUserData } from "@/actions/user";
import { getMyInstitute } from "@/actions/institute";
import { 
    INDUSTRIES, 
    DEGREE_LEVELS, 
    SPECIALIZATIONS,
    FIELDS_OF_STUDY,
    CURRENT_LEVELS,
    DEPARTMENTS,
    WORK_MODES,
    CURRENCIES
} from "@/app/data/industries";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export function SettingsDialog({ open, onOpenChange, user: sessionUser }) {
  const { data: session, update } = useSession();
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [imageTooBig, setImageTooBig] = useState(false);
  const [instituteData, setInstituteData] = useState(null);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const isInstituteAdmin = sessionUser?.role === "INSTITUTE_ADMIN";

  const [updateUserFn, _, updateLoading] = useFetch(updateUser);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(onboardingSchema),
  });

  const watchUserType = watch("userType");
  const watchDegree = watch("degree");
  const watchIsGraduated = watch("isGraduated");

  useEffect(() => {
    if (!open) {
      // Reset oversized flag when dialog closes
      setImageTooBig(false);
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      const fetchUser = async () => {
        setLoadingUser(true);
        try {
          if (isInstituteAdmin) {
            // For institute admins: load institute data instead
            const data = await getMyInstitute();
            setInstituteData(data);
          } else {
            const userData = await getUserData();
            if (userData && !userData.error) {
              setUser(userData);
              setProfileImage(userData.imageUrl);
              
              const initialValues = {
                name: userData.name || "",
                userType: userData.userType || (userData.experience ? "professional" : "student"),
                industry: userData.industry || "",
                specialization: userData.specialization || "",
                location: userData.location || "",
                skills: Array.isArray(userData.skills) ? userData.skills.join(", ") : (userData.skills || ""),
                bio: userData.bio || "",
                experience: userData.experience?.toString() || "0",
                college: userData.college || "",
                branch: userData.branch || "",
                degree: userData.degree || "",
                isGraduated: !!userData.graduationYear,
                currentYear: userData.currentYear?.toString() || "",
                graduationYear: userData.graduationYear?.toString() || "",
                currentLevel: userData.currentLevel || "",
                department: userData.department || "",
                workMode: userData.workMode || "",
                expectedCurrency: userData.expectedCurrency || "",
                inviteCode: userData.pendingInviteCode || "",
                imageUrl: userData.imageUrl || "",
              };
              
              reset(initialValues);
            } else if (userData?.error) {
              toast.error(userData.error);
            }
          }
        } catch (error) {
          toast.error("Failed to load settings");
        } finally {
          setLoadingUser(false);
        }
      };
      fetchUser();
    }
  }, [open, reset, isInstituteAdmin]);

  const onSubmit = async (values) => {
    // Block submission if oversized image is pending
    if (imageTooBig) {
      toast.error("Please upload a profile picture within the 2MB limit before saving.");
      return;
    }

    try {
      const { inviteCode, ...userData } = values;
      const result = await updateUserFn({
        ...userData,
      });

      if (result?.success) {
        let joinSuccess = true;
        
        // Only trigger join request if the invite code changed and is not empty
        if (inviteCode && inviteCode.trim() !== '' && inviteCode !== user?.pendingInviteCode) {
          try {
            await joinInstitute(inviteCode);
            toast.success("Join request sent to institute!");
          } catch (e) {
            joinSuccess = false;
            toast.error(e.message || "Failed to send join request");
          }
        }
        
        if (joinSuccess) {
            toast.success("Settings updated successfully");
            
            // Update session with new image if changed
            const isBase64 = values.imageUrl?.startsWith("data:image/");
            await update({ 
                ...(isBase64 ? { triggerImageUpdate: true } : { picture: values.imageUrl })
            });
            
            onOpenChange(false);
            router.refresh();
        }
      }
    } catch (error) {
      console.error("Update failed", error);
      toast.error("An error occurred while saving settings.");
    }
  };



  const getMaxYear = () => {
    if (!watchDegree) return 5;
    const degreeLower = watchDegree.toLowerCase();
    if (degreeLower.includes("b.tech") || degreeLower.includes("bachelor")) return 4;
    if (degreeLower.includes("m.tech") || degreeLower.includes("master")) return 2;
    if (degreeLower.includes("degree") || degreeLower.includes("bsc") || degreeLower.includes("bcom")) return 3;
    return 5;
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      // Mark as too big — block submission and show persistent warning
      setImageTooBig(true);
      toast.error("Image is too large (max 2MB). Please upload a smaller image to continue.", {
        duration: 6000,
      });
      // Reset input so the same file can be re-selected after resizing
      e.target.value = "";
      return;
    }

    // Valid file — clear any previous oversized flag
    setImageTooBig(false);
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileImage(reader.result);
      setValue("imageUrl", reader.result, { shouldValidate: true });
    };
    reader.readAsDataURL(file);
  };

  const handleCopyCode = () => {
    if (instituteData?.inviteCode) {
      navigator.clipboard.writeText(instituteData.inviteCode);
      setCopied(true);
      toast.success("Invite code copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            {isInstituteAdmin ? "Institute Settings" : "User Settings"}
          </DialogTitle>
        </DialogHeader>

        {loadingUser ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : isInstituteAdmin ? (
          /* ---- INSTITUTE ADMIN VIEW ---- */
          <div className="space-y-6 py-4">
            {/* Institute Identity */}
            <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Building2 className="h-7 w-7 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-lg">{instituteData?.name || "Your Institution"}</p>
                <p className="text-sm text-muted-foreground">{instituteData?.institutionType}</p>
              </div>
            </div>

            {/* Invite Code Card */}
            <div className="p-5 rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 space-y-3">
              <p className="text-sm font-semibold text-primary uppercase tracking-wider">Student Invite Code</p>
              <p className="text-xs text-muted-foreground">Share this code with your students so they can link their Gradvaly accounts to your institution.</p>
              <div className="flex items-center gap-3">
                <span className="flex-1 text-3xl font-mono font-bold tracking-[0.3em] text-slate-800 bg-white border rounded-lg px-4 py-3 text-center select-all">
                  {instituteData?.inviteCode || "—"}
                </span>
                <Button variant="outline" size="icon" className="h-12 w-12 shrink-0" onClick={handleCopyCode}>
                  {copied ? <Check className="h-5 w-5 text-green-500" /> : <Copy className="h-5 w-5" />}
                </Button>
              </div>
            </div>

            {/* Institute Details Summary */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Official Email", value: instituteData?.adminEmail },
                { label: "Phone", value: instituteData?.phone },
                { label: "Country", value: instituteData?.country },
                { label: "City", value: instituteData?.city },
                { label: "Admin Name", value: instituteData?.adminName },
                { label: "Designation", value: instituteData?.adminDesignation },
              ].map(({ label, value }) => value ? (
                <div key={label} className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium uppercase">{label}</p>
                  <p className="text-sm font-medium">{value}</p>
                </div>
              ) : null)}
            </div>

            <p className="text-xs text-muted-foreground pt-2">To update institution details, please contact support.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">

            <div className="flex flex-col items-center space-y-4 mb-6">
                <div className="relative h-24 w-24 rounded-full overflow-hidden bg-muted border-2 border-dashed border-muted-foreground/50 cursor-pointer group">
                    {profileImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={profileImage}
                            alt="Profile"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover rounded-full"
                        />
                    ) : (
                        <div className="h-full w-full flex items-center justify-center">
                            <Camera className="h-8 w-8 text-muted-foreground" />
                        </div>
                    )}
                    {/* Hover overlay */}
                    <label
                        htmlFor="settings-profile-upload"
                        className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer rounded-full"
                    >
                        <Camera className="h-6 w-6 text-white" />
                    </label>
                    <input 
                        type="file" 
                        id="settings-profile-upload" 
                        accept="image/*" 
                        className="hidden"
                        onChange={handleImageUpload}
                    />
                </div>
                <div className="text-center">
                    <label htmlFor="settings-profile-upload" className="cursor-pointer text-sm font-medium text-primary hover:underline">
                        {profileImage ? "Change Profile Picture" : "Upload Profile Picture"}
                    </label>
                    <p className="text-xs text-muted-foreground mt-1">Max 2MB (Optional)</p>
                </div>
            </div>
            
            <div className="space-y-2">
              <Label>User Type</Label>
              <RadioGroup 
                defaultValue={watchUserType} 
                onValueChange={(v) => setValue("userType", v)}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="student" id="s-student" />
                  <Label htmlFor="s-student" className="font-normal">Student</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="professional" id="s-professional" />
                  <Label htmlFor="s-professional" className="font-normal">Professional</Label>
                </div>
              </RadioGroup>
            </div>

            {watchUserType === "student" && (
              <>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="s-college">College *</Label>
                    <Input id="s-college" {...register("college")} />
                    {errors.college && <p className="text-red-500 text-xs">{errors.college.message}</p>}
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="s-degree">Degree Level *</Label>
                      <Select onValueChange={(value) => setValue("degree", value)} value={watch("degree")}>
                          <SelectTrigger id="s-degree">
                              <SelectValue placeholder="Select degree" />
                          </SelectTrigger>
                          <SelectContent>
                              {DEGREE_LEVELS.map((d) => (
                                  <SelectItem key={d} value={d}>{d}</SelectItem>
                              ))}
                          </SelectContent>
                      </Select>
                      {errors.degree && <p className="text-red-500 text-xs">{errors.degree.message}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="s-branch">Field of Study (Major) *</Label>
                    <Select onValueChange={(value) => setValue("branch", value)} value={watch("branch")}>
                        <SelectTrigger id="s-branch">
                            <SelectValue placeholder="Select major" />
                        </SelectTrigger>
                        <SelectContent>
                            {Object.entries(FIELDS_OF_STUDY).map(([category, majors]) => (
                                <div key={category}>
                                    <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">{category}</div>
                                    {majors.map(m => (
                                        <SelectItem key={m} value={m}>{m}</SelectItem>
                                    ))}
                                </div>
                            ))}
                        </SelectContent>
                    </Select>
                    {errors.branch && <p className="text-red-500 text-xs">{errors.branch.message}</p>}
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="s-isGraduated" 
                    checked={watchIsGraduated}
                    onCheckedChange={(checked) => {
                      setValue("isGraduated", checked);
                      if (checked) setValue("currentYear", "");
                      else setValue("graduationYear", "");
                    }}
                  />
                  <Label htmlFor="s-isGraduated" className="font-normal cursor-pointer">I have graduated</Label>
                </div>

                {!watchIsGraduated ? (
                  <div className="space-y-2">
                    <Label htmlFor="s-currentYear">Current Year *</Label>
                    <Input 
                      id="s-currentYear" 
                      type="number" 
                      min={1} 
                      max={getMaxYear()} 
                      {...register("currentYear")} 
                    />
                    {errors.currentYear && <p className="text-red-500 text-xs">{errors.currentYear.message}</p>}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="s-graduationYear">Year of Graduation *</Label>
                    <Input 
                      id="s-graduationYear" 
                      type="number" 
                      min={1950} 
                      max={new Date().getFullYear()} 
                      {...register("graduationYear")} 
                    />
                    {errors.graduationYear && <p className="text-red-500 text-xs">{errors.graduationYear.message}</p>}
                  </div>
                )}
                
                <div className="space-y-2 mt-4 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="s-inviteCode">Institute Invite Code (Optional)</Label>
                    {user?.pendingInviteCode && (
                      <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                        Pending Approval
                      </span>
                    )}
                  </div>
                  <Input 
                    id="s-inviteCode" 
                    placeholder="Enter institute invite code" 
                    {...register("inviteCode")} 
                    className={user?.pendingInviteCode ? "bg-muted/30" : ""}
                  />
                  <p className="text-xs text-muted-foreground">
                    {user?.pendingInviteCode 
                      ? "You have a pending request to join an institute. You can update the code to request a different one."
                      : "Enter this code to request joining an institute."
                    }
                  </p>
                </div>
              </>
            )}

            {watchUserType === "professional" && (
                <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="s-currentLevel">Current Level *</Label>
                        <Select onValueChange={(value) => setValue("currentLevel", value)} value={watch("currentLevel")}>
                            <SelectTrigger id="s-currentLevel">
                                <SelectValue placeholder="Select level" />
                            </SelectTrigger>
                            <SelectContent>
                                {CURRENT_LEVELS.map((lvl) => (
                                    <SelectItem key={lvl} value={lvl}>{lvl}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="s-department">Function/Department *</Label>
                        <Select onValueChange={(value) => setValue("department", value)} value={watch("department")}>
                            <SelectTrigger id="s-department">
                                <SelectValue placeholder="Select department" />
                            </SelectTrigger>
                            <SelectContent>
                                {DEPARTMENTS.map((dept) => (
                                    <SelectItem key={dept} value={dept}>{dept.split(" (")[0]}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="s-experience">Years of Experience</Label>
                    <Input type="number" id="s-experience" {...register("experience")} />
                </div>
              </>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="s-industry">Industry/Sector *</Label>
                    <Select onValueChange={(v) => setValue("industry", v)} value={watch("industry")}>
                        <SelectTrigger><SelectValue placeholder="Select Industry" /></SelectTrigger>
                        <SelectContent>
                            {INDUSTRIES.map((ind) => (
                                <SelectItem key={ind} value={ind}>{ind}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="s-specialization">Specialization</Label>
                    <Select onValueChange={(v) => setValue("specialization", v)} value={watch("specialization")}>
                        <SelectTrigger><SelectValue placeholder="Select Specialization" /></SelectTrigger>
                        <SelectContent>
                            {(Array.isArray(SPECIALIZATIONS[watch("industry")])
                                ? SPECIALIZATIONS[watch("industry")]
                                : Object.values(SPECIALIZATIONS).flat()
                            ).map((sub) => (
                                <SelectItem key={sub} value={sub}>{sub}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Work Mode Preference</Label>
                    <Select onValueChange={(v) => setValue("workMode", v)} value={watch("workMode")}>
                        <SelectTrigger><SelectValue placeholder="Select work mode" /></SelectTrigger>
                        <SelectContent>
                            {WORK_MODES.map((mode) => (
                                <SelectItem key={mode} value={mode}>{mode}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Salary Currency</Label>
                    <Select onValueChange={(v) => setValue("expectedCurrency", v)} value={watch("expectedCurrency")}>
                        <SelectTrigger><SelectValue placeholder="Select currency" /></SelectTrigger>
                        <SelectContent>
                            {CURRENCIES.map((curr) => (
                                <SelectItem key={curr.value} value={curr.value}>{curr.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="s-location">Location</Label>
              <Input id="s-location" {...register("location")} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="s-skills">Skills (comma separated)</Label>
              <Input id="s-skills" {...register("skills")} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="s-bio">Bio</Label>
              <Textarea id="s-bio" {...register("bio")} className="h-20" />
            </div>

            <div className="pt-4">
              <Button type="submit" className="w-full" disabled={updateLoading}>
                {updateLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
