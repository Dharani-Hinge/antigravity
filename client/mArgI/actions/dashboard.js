"use server"

import { auth } from "@/auth";

const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://gradvaly.com/api/v1";

async function apiFetch(endpoint, options = {}) {
    const session = await auth();
    if (!session?.accessToken) throw new Error("Unauthorized");

    console.log(`[apiFetch] Calling ${endpoint} with token: ${session.accessToken ? 'Present' : 'MISSING'}`);
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        next: options.method && options.method !== "GET" ? undefined : { revalidate: 300 },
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

export async function getIndustryInsights(industry) {
    if (!industry) return null;
    try {
        console.log(`[getIndustryInsights] Fetching insights for industry: ${industry}`);
        const insights = await safeApiFetch(`/insights/${encodeURIComponent(industry)}`);
        return insights && !insights.error ? insights : null;
    } catch (error) {
        console.error("Error fetching industry insights:", error);
        return null;
    }
}

export async function getUserDashboardData() {
    try {
        const stats = await safeApiFetch("/dashboard/stats");
        if (!stats || stats.error) throw new Error(stats?.error || "Unauthorized or user data not found");
        
        // Fetch full industry pulse data for the summary sections
        // Note: Keep this for backward compatibility or individual calls, 
        // but prefer calling stats and insights in parallel from the page.
        const insights = await getIndustryInsights(stats.industry);

        return {
            userData: stats,
            insights: insights
        };
    } catch (error) {
        console.error("Error fetching dashboard data:", error);
        throw error;
    }
}

export async function fetchMarketTrends() {
    try {
        const trends = await safeApiFetch("/insights/trends");
        return trends || { trendingRoles: [], salaryData: null };
    } catch (error) {
        console.error("Error fetching market trends:", error);
        return { trendingRoles: [], salaryData: null };
    }
}

export async function getUpgradeSkills() {
    try {
        const result = await safeApiFetch("/insights/skills");
        if (!result) return { currentStatus: {}, upgradeSkills: [] };
        return {
            currentStatus: result.currentStatus || {},
            upgradeSkills: result.upgradeSkills || []
        };
    } catch (error) {
        console.error("Error fetching upgrade skills:", error);
        return { currentStatus: {}, upgradeSkills: [] };
    }
}

export async function getProfileAnalysis() {
    try {
        const result = await safeApiFetch("/dashboard/profile-analysis");
        return result && !result.error ? result : null;
    } catch (error) {
        console.error("Error fetching profile analysis:", error);
        return null;
    }
}

export async function refreshProfileAnalysis() {
    try {
        const result = await safeApiFetch("/dashboard/profile-analysis/refresh", { method: "POST" });
        return result && !result.error ? result : null;
    } catch (error) {
        console.error("Error refreshing profile analysis:", error);
        return null;
    }
}


