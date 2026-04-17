"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { onboardingSchema } from "@/lib/validations";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Loader2, UploadCloud, FileText, Camera } from "lucide-react";
import useFetch from "@/app/hooks/use-fetch";
import { updateUser } from "@/actions/user";
import { useSession } from "next-auth/react";
import { parseResumeForOnboarding } from "@/actions/onboarding-resume";
import InstituteOnboardingForm from "./institute-onboarding-form";
import { 
    INDUSTRIES, 
    DEGREE_LEVELS, 
    FIELDS_OF_STUDY, 
    CURRENT_LEVELS, 
    DEPARTMENTS, 
    SPECIALIZATIONS, 
    WORK_MODES, 
    CURRENCIES 
} from "@/app/data/industries";
import Image from "next/image";

import { joinInstitute } from "@/actions/institute";

const OnboardingForm = () => {
    const [userType, setUserType] = useState(null);
    const [isGraduated, setIsGraduated] = useState(false);
    const [fillMethod, setFillMethod] = useState("manual");
    const [resumeFile, setResumeFile] = useState(null);
    const [isParsing, setIsParsing] = useState(false);
    const [profileImage, setProfileImage] = useState(null);
    const [parsedResumeMarkdown, setParsedResumeMarkdown] = useState(null);

    
    const router = useRouter();
    const { data: session, update } = useSession();

    const [updateUserFn, updateResult, updateLoading] = useFetch(updateUser);
    const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm({
        resolver: zodResolver(onboardingSchema),
        defaultValues: {
            userType: "",
            industry: "",
            specialization: "",
            location: "",
            skills: "",
            bio: "",
            experience: "",
            college: "",
            branch: "",
            degree: "",
            currentYear: "",
            graduationYear: "",
            isGraduated: false,
            currentLevel: "",
            department: "",
            workMode: "",
            expectedCurrency: "",
            inviteCode: "",
            imageUrl: session?.user?.image || ""
        }
    });

    useEffect(() => {
        if (session?.user?.image && !profileImage) {
            setProfileImage(session.user.image);
            setValue("imageUrl", session.user.image);
        }
    }, [session, profileImage, setValue]);

    const onSubmit = async (values) => {
        const { inviteCode, ...userData } = values;
        console.log("[OnboardingForm] Submitting values:", userData);
        try {
            const result = await updateUserFn({
               ...userData,
               resumeContent: parsedResumeMarkdown // Pass the parsed resume to create a DB record
            });

            if (result?.success) {
                let joinSuccess = true;
                if (inviteCode && inviteCode.trim() !== '') {
                    try {
                        await joinInstitute(inviteCode);
                        toast.success("Join request sent to institute!");
                    } catch (e) {
                        joinSuccess = false;
                        console.error("Failed to send join request", e);
                        toast.error(e.message || "Failed to send join request");
                    }
                }
                
                if (joinSuccess) {
                    toast.success("Profile updated successfully");
                    
                    const isBase64 = userData.imageUrl?.startsWith("data:image/");
                    await update({ 
                        onboarded: true, 
                        ...(isBase64 ? { triggerImageUpdate: true } : { picture: userData.imageUrl })
                    });
                    
                    window.location.href = "/dashboard";
                }
            } else if (result?.error) {
                console.error("[OnboardingForm] Backend error:", result.error);
                toast.error(result.error);
            }
        } catch (error) {
            console.error("Onboarding failed", error);
            toast.error("An unexpected error occurred. Please try again.");
        }
    };



    useEffect(() => {
        if (updateResult?.error && !updateLoading) {
            toast.error(updateResult.error);
        }
    }, [updateResult, updateLoading]);

    const watchDegree = watch("degree");
    const watchIsGraduated = watch("isGraduated");
    const watchCurrentYear = watch("currentYear");
    const watchIndustry = watch("industry");
    const watchSpecialization = watch("specialization");


    const handleUserTypeChange = (value) => {
        setUserType(value);
        setValue("userType", value, { shouldValidate: true });
        setFillMethod("manual");
        setResumeFile(null);
        setParsedResumeMarkdown(null);
        
        if (value === "student") {
            setValue("experience", "", { shouldValidate: true });
            setValue("college", "", { shouldValidate: true });
            setValue("branch", "", { shouldValidate: true });
            setValue("degree", "", { shouldValidate: true });
            setValue("isGraduated", false, { shouldValidate: true });
            setValue("currentYear", "", { shouldValidate: true });
            setValue("graduationYear", "", { shouldValidate: true });
            setValue("currentLevel", "", { shouldValidate: true });
            setValue("department", "", { shouldValidate: true });
            setIsGraduated(false);
        } else {
            setValue("college", "", { shouldValidate: true });
            setValue("branch", "", { shouldValidate: true });
            setValue("degree", "", { shouldValidate: true });
            setValue("isGraduated", undefined, { shouldValidate: true });
            setValue("currentYear", "", { shouldValidate: true });
            setValue("graduationYear", "", { shouldValidate: true });
            setValue("experience", "", { shouldValidate: true });
            setValue("currentLevel", "", { shouldValidate: true });
            setValue("department", "", { shouldValidate: true });
        }
    };

    const handleParseResume = async () => {
        if (!resumeFile) {
            toast.error("Please select a resume file first");
            return;
        }
        
        setIsParsing(true);
        const formData = new FormData();
        formData.append("resume", resumeFile);
        
        try {
            const res = await parseResumeForOnboarding(formData);
            if (res.success && res.data) {
                const data = res.data;
                
                // Save the markdown content for later submission
                setParsedResumeMarkdown(res.markdown);
                
                if (data.location) setValue("location", data.location, { shouldValidate: true });
                if (data.skills) setValue("skills", data.skills, { shouldValidate: true });
                if (data.bio) setValue("bio", data.bio, { shouldValidate: true });
                if (data.workMode) setValue("workMode", data.workMode, { shouldValidate: true });
                if (data.expectedCurrency) setValue("expectedCurrency", data.expectedCurrency, { shouldValidate: true });
                
                if (userType === "student") {
                    if (data.college) setValue("college", data.college, { shouldValidate: true });
                    if (data.degree) setValue("degree", data.degree, { shouldValidate: true });
                    if (data.branch) setValue("branch", data.branch, { shouldValidate: true });
                    
                    setIsGraduated(data.isGraduated === true);
                    setValue("isGraduated", data.isGraduated === true, { shouldValidate: true });
                    
                    if (data.isGraduated === true && data.graduationYear) {
                        setValue("graduationYear", String(data.graduationYear), { shouldValidate: true });
                        setValue("currentYear", "");
                    } else if (data.isGraduated === false && data.currentYear) {
                        setValue("currentYear", String(data.currentYear), { shouldValidate: true });
                        setValue("graduationYear", "");
                    }
                } else if (userType === "professional") {
                    if (data.experience) setValue("experience", String(data.experience), { shouldValidate: true });
                    if (data.currentLevel) setValue("currentLevel", data.currentLevel, { shouldValidate: true });
                    if (data.department) setValue("department", data.department, { shouldValidate: true });
                }
                
                toast.success("Resume parsed successfully! Please assign your industry and review the fields.");
                setFillMethod("manual"); 
            } else {
                toast.error(res.error || "Failed to parse resume");
            }
        } catch (error) {
            toast.error("Something went wrong parsing your resume");
        } finally {
            setIsParsing(false);
        }
    };
    
    const handleGraduationChange = (checked) => {
        setIsGraduated(checked);
        setValue("isGraduated", checked);
        if (checked) setValue("currentYear", "");
        else setValue("graduationYear", "");
    };
    
    const handleCurrentYearChange = (e) => {
        setValue("currentYear", e.target.value);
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
        if (file) {
            // Check sizes
            if (file.size > 2 * 1024 * 1024) {
                toast.error("Profile pic should be within the limit. Please re-upload.");
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setProfileImage(reader.result);
                setValue("imageUrl", reader.result, { shouldValidate: true });
            };
            reader.readAsDataURL(file);
        }
    };
    
    const onError = (errors) => {
        const values = watch();
        console.error("[OnboardingForm] Validation failed!", { errors, values });
        const missingFields = Object.keys(errors);
        if (missingFields.length > 0) {
            const fieldList = missingFields.join(", ");
            toast.error(`Please fill in: ${fieldList}`);
        }
    };

    return(
      <div className="flex items-center justify-center px-4 mb-20">
        <Card className="w-full max-w-2xl mt-10 mx-auto">
            <CardHeader>
                <CardTitle className="gradient-title text-4xl">Create your profile</CardTitle>
                <CardDescription>Select your role and provide details to get personalized career insights and recommendations</CardDescription>
            </CardHeader>
            <CardContent>
                {/* User Type Selection */}
                <div className="space-y-3 mb-6">
                    <Label className="text-base font-medium">Select your role to continue:</Label>
                    <RadioGroup 
                        value={userType}
                        onValueChange={handleUserTypeChange} 
                        className="flex flex-col sm:flex-row gap-4"
                    >
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="student" id="student" />
                            <Label htmlFor="student" className="font-normal cursor-pointer">Student</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="professional" id="professional" />
                            <Label htmlFor="professional" className="font-normal cursor-pointer">Professional</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="institute" id="institute" />
                            <Label htmlFor="institute" className="font-normal cursor-pointer">Institute / Organization</Label>
                        </div>
                    </RadioGroup>
                    {errors.userType && (<p className="text-red-500 text-sm">{errors.userType.message}</p>)}
                </div>

                {userType === 'institute' ? (
                    <InstituteOnboardingForm />
                ) : (
                <form className="space-y-6 animate-in fade-in duration-500" onSubmit={handleSubmit(onSubmit, onError)}>
                    
                    {userType && (
                        <div className="flex flex-col items-center space-y-3 py-4">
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
                                {/* Click overlay */}
                                <label
                                    htmlFor="profile-upload"
                                    className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer rounded-full"
                                >
                                    <Camera className="h-6 w-6 text-white" />
                                </label>
                                <input
                                    type="file"
                                    id="profile-upload"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleImageUpload}
                                />
                            </div>
                            <div className="text-center">
                                <label htmlFor="profile-upload" className="cursor-pointer text-sm font-medium text-primary hover:underline">
                                    {profileImage ? "Change Profile Picture" : "Upload Profile Picture"}
                                </label>
                                <p className="text-xs text-muted-foreground mt-0.5">Max 2MB (Optional)</p>
                            </div>
                        </div>
                    )}



                    {userType && (
                        <div className="space-y-3 bg-muted/50 p-4 rounded-lg border">
                            <Label>How would you like to fill your profile?</Label>
                            <RadioGroup value={fillMethod} onValueChange={setFillMethod} className="flex flex-col sm:flex-row gap-4">
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="resume" id="fill-resume" />
                                    <Label htmlFor="fill-resume" className="font-normal cursor-pointer flex items-center gap-1">
                                        Fill with Resume <FileText className="h-4 w-4 text-primary" />
                                    </Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="manual" id="fill-manual" />
                                    <Label htmlFor="fill-manual" className="font-normal cursor-pointer">Fill Manually</Label>
                                </div>
                            </RadioGroup>
                        </div>
                    )}

                    {userType && fillMethod === "resume" && (
                        <div className="space-y-4 border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center text-center bg-card">
                            <UploadCloud className="h-10 w-10 text-muted-foreground mb-2" />
                            <Label htmlFor="resume-upload" className="cursor-pointer text-sm font-medium text-primary hover:underline">
                                Browse to upload your resume (PDF, DOCX)
                            </Label>
                            <p className="text-xs text-muted-foreground mt-1">
                                {resumeFile ? resumeFile.name : `Max 5MB • We'll auto-extract your details`}
                            </p>
                            <input 
                                id="resume-upload" 
                                type="file" 
                                accept=".pdf,.docx,.doc" 
                                className="hidden" 
                                onChange={(e) => {
                                    if (e.target.files && e.target.files.length > 0) {
                                        setResumeFile(e.target.files[0]);
                                    }
                                }} 
                            />
                            {resumeFile && (
                                <Button 
                                    type="button" 
                                    onClick={handleParseResume} 
                                    disabled={isParsing}
                                    variant="secondary"
                                    className="mt-4 w-full sm:w-auto"
                                >
                                    {isParsing ? ( <> <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing Resume... </> ) : ("Auto-fill Form")}
                                </Button>
                            )}
                        </div>
                    )}

                    {/* Conditional Fields for Students */}
                    {userType === "student" && fillMethod === "manual" && (
                        <>
                            <div className="space-y-2">
                                <Label htmlFor="college">College Name *</Label>
                                <Input 
                                    id="college"
                                    placeholder="Enter your college name"
                                    {...register("college")}
                                />
                                {errors.college && (<p className="text-red-500 text-sm">{errors.college.message}</p>)}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="inviteCode">Institute Invite Code (Optional)</Label>
                                <Input 
                                    id="inviteCode"
                                    placeholder="Enter invite code if you have one"
                                    {...register("inviteCode")}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="degree">Degree Level *</Label>
                                <Select onValueChange={(value) => setValue("degree", value)} value={watch("degree")}>
                                    <SelectTrigger id="degree">
                                        <SelectValue placeholder="Select degree" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DEGREE_LEVELS.map((d) => (
                                            <SelectItem key={d} value={d}>{d}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errors.degree && (<p className="text-red-500 text-sm">{errors.degree.message}</p>)}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="branch">Field of Study (Major) *</Label>
                                <Select onValueChange={(value) => setValue("branch", value)} value={watch("branch")}>
                                    <SelectTrigger id="branch">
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
                                {errors.branch && (<p className="text-red-500 text-sm">{errors.branch.message}</p>)}
                            </div>

                            <div className="space-y-3 pt-2">
                                <Label>Education Status *</Label>
                                <RadioGroup 
                                    value={isGraduated ? "graduated" : "studying"} 
                                    onValueChange={(val) => handleGraduationChange(val === "graduated")}
                                    className="flex flex-col sm:flex-row gap-4"
                                >
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="studying" id="studying" />
                                        <Label htmlFor="studying" className="font-normal cursor-pointer">Currently Studying</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="graduated" id="graduated" />
                                        <Label htmlFor="graduated" className="font-normal cursor-pointer">Graduated</Label>
                                    </div>
                                </RadioGroup>
                                {errors.isGraduated && (<p className="text-red-500 text-sm">{errors.isGraduated.message}</p>)}
                            </div>

                            {/* Conditional Year Input */}
                            {watchIsGraduated !== true && watchDegree && (
                                <div className="space-y-2">
                                    <Label htmlFor="currentYear">Current Year *</Label>
                                    <Input 
                                        id="currentYear"
                                        type="number"
                                        min={1}
                                        max={getMaxYear()}
                                        placeholder={`Enter year (1-${getMaxYear()})`}
                                        {...register("currentYear")}
                                        onChange={handleCurrentYearChange}
                                    />
                                    {errors.currentYear && (<p className="text-red-500 text-sm">{errors.currentYear.message}</p>)}
                                </div>
                            )}

                            {watchIsGraduated === true && (
                                <div className="space-y-2">
                                    <Label htmlFor="graduationYear">Year of Graduation *</Label>
                                    <Input 
                                        id="graduationYear"
                                        type="number"
                                        min={1950}
                                        max={new Date().getFullYear()}
                                        placeholder="e.g., 2022"
                                        {...register("graduationYear")}
                                    />
                                    {errors.graduationYear && (<p className="text-red-500 text-sm">{errors.graduationYear.message}</p>)}
                                </div>
                            )}
                        </>
                    )}

                    {/* Conditional Fields for Professionals */}
                    {userType === "professional" && fillMethod === "manual" && (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="currentLevel">Current Level *</Label>
                                    <Select onValueChange={(value) => setValue("currentLevel", value)}>
                                        <SelectTrigger id="currentLevel">
                                            <SelectValue placeholder="Select level" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {CURRENT_LEVELS.map((lvl) => (
                                                <SelectItem key={lvl} value={lvl}>{lvl}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.currentLevel && (<p className="text-red-500 text-sm">{errors.currentLevel.message}</p>)}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="department">Function/Department *</Label>
                                    <Select onValueChange={(value) => setValue("department", value)}>
                                        <SelectTrigger id="department">
                                            <SelectValue placeholder="Select department" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {DEPARTMENTS.map((dept) => (
                                                <SelectItem key={dept} value={dept}>{dept.split(" (")[0]}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.department && (<p className="text-red-500 text-sm">{errors.department.message}</p>)}
                                </div>
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="experience">Years of Experience *</Label>
                                <Input 
                                    id="experience"
                                    type="number"
                                    min={0}
                                    max={50}
                                    placeholder="Enter years of experience"
                                    {...register("experience")}
                                />
                                {errors.experience && (<p className="text-red-500 text-sm">{errors.experience.message}</p>)}
                            </div>
                        </>
                    )}

                    {/* Common Fields */}
                    {userType && fillMethod === "manual" && (
                        <>
                            <div className="border-t pt-6 mt-6">
                                <h3 className="font-medium mb-4 text-lg">Industry & Career Focus</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="industry">Industry/Sector *</Label>
                                        <Select 
                                            value={watchIndustry || ""}
                                            onValueChange={(value) => {
                                                setValue("industry", value);
                                                setValue("specialization", ""); // reset specialization when industry changes
                                            }}
                                        >
                                            <SelectTrigger id="industry">
                                                <SelectValue placeholder="Select an industry" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {INDUSTRIES.map((ind) => (
                                                    <SelectItem key={ind} value={ind}>{ind}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.industry && (<p className="text-red-500 text-sm">{errors.industry.message}</p>)}
                                    </div>
    
                                    <div className="space-y-2">
                                        <Label htmlFor="specialization">Specialization *</Label>
                                        <Select
                                            key={watchIndustry}
                                            value={watchSpecialization || ""}
                                            onValueChange={(value) => setValue("specialization", value)}
                                            disabled={!watchIndustry}
                                        >
                                            <SelectTrigger id="specialization">
                                                <SelectValue placeholder={watchIndustry ? "Select a specialization..." : "Select industry first..."} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {watchIndustry && SPECIALIZATIONS[watchIndustry] ? (
                                                    SPECIALIZATIONS[watchIndustry].map((spec) => (
                                                        <SelectItem key={spec} value={spec}>{spec}</SelectItem>
                                                    ))
                                                ) : watchIndustry === "Other" ? (
                                                    <SelectItem value="Other">Other</SelectItem>
                                                ) : (
                                                    <SelectItem value="none" disabled>Select an industry first</SelectItem>
                                                )}
                                            </SelectContent>
                                        </Select>
                                        {errors.specialization && (<p className="text-red-500 text-sm">{errors.specialization.message}</p>)}
                                    </div>
                                </div>
                            </div>
                            
                            <div className="border-t pt-6 mt-6">
                                <h3 className="font-medium mb-4 text-lg">Preferences & Background</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="workMode">Work Mode Preference *</Label>
                                        <Select onValueChange={(value) => setValue("workMode", value)}>
                                            <SelectTrigger id="workMode">
                                                <SelectValue placeholder="Select work mode" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {WORK_MODES.map((mode) => (
                                                    <SelectItem key={mode} value={mode}>{mode}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.workMode && (<p className="text-red-500 text-sm">{errors.workMode.message}</p>)}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="expectedCurrency">Salary Currency *</Label>
                                        <Select onValueChange={(value) => setValue("expectedCurrency", value)}>
                                            <SelectTrigger id="expectedCurrency">
                                                <SelectValue placeholder="Select currency" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {CURRENCIES.map((curr) => (
                                                    <SelectItem key={curr.value} value={curr.value}>{curr.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.expectedCurrency && (<p className="text-red-500 text-sm">{errors.expectedCurrency.message}</p>)}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="location">Country / Location *</Label>
                                <Input 
                                    id="location"
                                    placeholder="Enter your country/location"
                                    {...register("location")}/>      
                                {errors.location && (<p className="text-red-500 text-sm">{errors.location.message}</p>)}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="skills">Skills *</Label>
                                <Input 
                                    id="skills"
                                    placeholder="Enter your skills separated by commas"
                                    {...register("skills")}/>      
                                {errors.skills && (<p className="text-red-500 text-sm">{errors.skills.message}</p>)}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="bio">Professional Bio *</Label>
                                <Textarea 
                                    id="bio"
                                    placeholder="Tell us about yourself"
                                    className="h-32"
                                    {...register("bio")}/>      
                                {errors.bio && (<p className="text-red-500 text-sm">{errors.bio.message}</p>)}
                            </div>

                            <Button type="submit" className="w-full" disabled={updateLoading}>
                                {updateLoading ? ( <> <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Securing Profile... </> ) : ("Complete Profile")}
                            </Button>
                        </>
                    )}
                </form>
                )}
            </CardContent>
        </Card>
      </div>
    )
};

export default OnboardingForm;