"use server"

import { auth } from "@/auth";

const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://gradvaly.com/api/v1";

async function apiFetch(endpoint, options = {}) {
    const session = await auth();
    if (!session?.accessToken) throw new Error("Unauthorized");

    const targetUrl = `${API_BASE_URL}${endpoint}`;
    console.log(`[voiceApiFetch] Calling ${targetUrl}`);
    const response = await fetch(targetUrl, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.accessToken}`,
            ...options.headers,
        },
    });

    if (response.status === 404) return null;

    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.detail || "Request failed");
    }
    return result;
}

/** Start voice interview session - returns 10 questions */
export async function startVoicePool() {
    try {
        return await apiFetch("/voice/start", { method: "POST" });
    } catch (error) {
        console.error("Error starting voice pool:", error);
        throw error;
    }
}

/** Send one turn (question + transcript), get AI response text */
export async function sendVoiceTurn(data) {
    try {
        return await apiFetch("/voice/turn", {
            method: "POST",
            body: JSON.stringify(data),
        });
    } catch (error) {
        console.error("Error sending voice turn:", error);
        throw error;
    }
}

/** Save completed session results */
export async function completeVoiceSession(data) {
    try {
        return await apiFetch("/voice/complete", {
            method: "POST",
            body: JSON.stringify(data),
        });
    } catch (error) {
        console.error("Error completing voice session:", error);
        throw error;
    }
}

/** Fetch all past voice assessments */
export async function getVoiceAssessments() {
    try {
        const result = await apiFetch("/voice/assessments");
        return result || [];
    } catch (error) {
        console.error("Error fetching voice assessments:", error);
        return [];
    }
}
