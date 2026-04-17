"use server"

import { auth } from "@/auth";

const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://gradvaly.com/api/v1";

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

export async function getRecommendedJobs(location = "", role = "", jobType = "") {
    try {
        const queryParams = new URLSearchParams();
        if (location) queryParams.append("location", location);
        if (role)     queryParams.append("role", role);
        if (jobType)  queryParams.append("job_type", jobType);

        const queryString = queryParams.toString();
        const endpoint = `/jobs${queryString ? `?${queryString}` : ""}`;

        return await apiFetch(endpoint);
    } catch (error) {
        console.error("Error fetching recommended jobs:", error);
        return [];
    }
}

export async function saveJob(jobData) {
    return await apiFetch("/jobs", {
        method: "POST",
        body: JSON.stringify(jobData),
    });
}
