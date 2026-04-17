"use server"

import { auth } from "@/auth";

const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://gradvaly.com/api/v1";


async function apiFetch(endpoint, options = {}) {
    const session = await auth();
    if (!session?.accessToken) throw new Error("Unauthorized");

    const targetUrl = `${API_BASE_URL}${endpoint}`;
    const response = await fetch(targetUrl, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.accessToken}`,
            ...options.headers,
        },
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || "Request failed");
    return result;
}

export async function checkCoverLetterLimit() {
    try {
        return await apiFetch("/applications/check-limit");
    } catch (error) {
        throw new Error(error.message);
    }
}

export async function generateCoverLetter(data) {
    try {
        return await apiFetch("/applications/generate-letter", {
            method: "POST",
            body: JSON.stringify(data),
        });
    } catch (error) {
        throw new Error(error.message);
    }
}

export async function getCoverLetters() {
    try {
        return await apiFetch("/applications/cover-letters");
    } catch (error) {
        console.error("Error fetching cover letters:", error);
        return [];
    }
}

export async function getUserCoverLetterStats() {
    try {
        return await apiFetch("/applications/stats");
    } catch (error) {
        console.error("Error fetching cover letter stats:", error);
        return { canCreate: false, count: 0, limit: 3 };
    }
}

export async function deleteCoverLetter(id) {
    try {
        return await apiFetch(`/applications/cover-letters/${id}`, {
            method: "DELETE",
        });
    } catch (error) {
        throw new Error(error.message);
    }
}

export async function getCoverLetter(id) {
    try {
        return await apiFetch(`/applications/cover-letters/${id}`);
    } catch (error) {
        console.error("Error fetching cover letter:", error);
        return null;
    }
}

export async function updateCoverLetter(id, data) {
    try {
        return await apiFetch(`/applications/cover-letters/${id}`, {
            method: "PATCH",
            body: JSON.stringify(data),
        });
    } catch (error) {
        throw new Error(error.message);
    }
}


