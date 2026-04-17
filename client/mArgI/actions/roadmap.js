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

    if (response.status === 404) return null;
    
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || "Request failed");
    return result;
}

export async function updateTaskStatus(milestoneId, taskId, completed) {
    return await apiFetch(`/applications/milestone/${milestoneId}/task`, {
        method: "PATCH",
        body: JSON.stringify({ taskId, completed })
    });
}
