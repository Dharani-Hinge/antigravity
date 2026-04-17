"use server"

import { auth } from "@/auth";

const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://gradvaly.com/api/v1";

async function apiFetch(endpoint, options = {}) {
    const session = await auth();
    if (!session?.accessToken) throw new Error("Unauthorized");

    const isFormData = options.body instanceof FormData;
    const targetUrl = `${API_BASE_URL}${endpoint}`;
    
    const response = await fetch(targetUrl, {
        ...options,
        headers: {
            ...(isFormData ? {} : { "Content-Type": "application/json" }),
            "Authorization": `Bearer ${session.accessToken}`,
            ...options.headers,
        },
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || "Request failed");
    return result;
}

async function safeApiFetch(endpoint, options = {}) {
    try {
        const session = await auth();
        if (!session?.accessToken) {
            console.log(`[safeApiFetch] No accessToken found for ${endpoint}`);
            return { error: "Authentication session expired. Please sign in again." };
        }
        return await apiFetch(endpoint, options);
    } catch (error) {
        console.error(`[safeApiFetch] Error for ${endpoint}:`, error.message);
        return { error: error.message }; 
    }
}

export async function createResume(data) {
    return await safeApiFetch("/resume", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

export async function cleanupEmptyResumes() {
    return await safeApiFetch("/resume/cleanup", {
        method: "DELETE",
    });
}

export async function getResume(id) {
    try {
        return await safeApiFetch(`/resume/${id}`);
    } catch (error) {
        console.error(`Error fetching resume ${id}:`, error);
        throw error;
    }
}

export async function updateResume(id, data) {
    try {
        return await safeApiFetch(`/resume/${id}`, {
            method: "PUT",
            body: JSON.stringify(data),
        });
    } catch (error) {
        return { error: error.message };
    }
}

export async function deleteResume(id) {
    try {
        return await safeApiFetch(`/resume/${id}`, {
            method: "DELETE",
        });
    } catch (error) {
        return { error: error.message };
    }
}

export async function getResumes() {
    try {
        const result = await safeApiFetch("/resume");
        return result || [];
    } catch (error) {
        console.error("Error fetching resumes:", error);
        return [];
    }
}

// Aliases for compatibility
export const getAllResumes = getResumes;
export const getResumeById = getResume;

export async function getUserResumeStats() {
    try {
        return await safeApiFetch("/resume/stats");
    } catch (error) {
        console.error("Error fetching user resume stats:", error);
        return { count: 0, limit: 3, canCreate: false };
    }
}

export const checkResumeCreationLimit = async () => {
    const stats = await getUserResumeStats();
    return stats.canCreate;
};

export async function saveResumeFile(formData) {
    return await safeApiFetch("/resume/upload", {
        method: "POST",
        body: formData,
    });
}

export async function improvedWithAI(content) {
    return await safeApiFetch("/resume/improve", {
        method: "POST",
        body: JSON.stringify({ content }),
    });
}

export async function analyzeResume(content) {
    return await safeApiFetch("/resume/analyze", {
        method: "POST",
        body: JSON.stringify({ content }),
    });
}

export async function fullImproveResume(content) {
    return await safeApiFetch("/resume/full-improve", {
        method: "POST",
        body: JSON.stringify({ content }),
    });
}

