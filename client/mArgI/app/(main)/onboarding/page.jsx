import OnboardingForm from "./_components/onboarding-form";
import { getUserOnboardingStatus } from "@/actions/user";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
    const status = await getUserOnboardingStatus();
    
    if (status?.isOnboarded) {
        redirect("/dashboard");
    }

    return (
        <main>
           <OnboardingForm />
        </main>
    );
}
