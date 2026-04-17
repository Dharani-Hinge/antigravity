"use server";

import { auth } from "@/auth";

const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://gradvaly.com/api/v1";

export async function getInstituteStats() {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/stats`, {
        headers: { "Authorization": `Bearer ${session.accessToken}` },
    });
    return response.json();
}

export async function getInstituteStudents() {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/students`, {
        headers: { "Authorization": `Bearer ${session.accessToken}` },
    });
    return response.json();
}

export async function getLearningStats() {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/learning-stats`, {
        headers: { "Authorization": `Bearer ${session.accessToken}` },
        next: { revalidate: 300 },
    });
    return response.json();
}

export async function getHiringStats() {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/hiring-stats`, {
        headers: { "Authorization": `Bearer ${session.accessToken}` },
        next: { revalidate: 300 },
    });
    return response.json();
}

export async function getCampusEvents() {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/events`, {
        headers: { "Authorization": `Bearer ${session.accessToken}` },
        next: { revalidate: 300 },
    });
    return response.json();
}

export async function createCampusEvent(data) {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/events`, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${session.accessToken}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });
    return response.json();
}

export async function getAcademicsStats() {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/academics`, {
        headers: {
            "Authorization": `Bearer ${session.accessToken}`
        },
        next: { revalidate: 300 }
    });
    return response.json();
}

export async function getReportsStats() {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/reports`, {
        headers: {
            "Authorization": `Bearer ${session.accessToken}`
        },
        next: { revalidate: 300 }
    });
    return response.json();
}

export async function getCommunicationStats() {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/communication`, {
        headers: {
            "Authorization": `Bearer ${session.accessToken}`
        },
        next: { revalidate: 300 }
    });
    return response.json();
}

export async function importStudents(students) {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/import-students`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.accessToken}`
        },
        body: JSON.stringify({ students })
    });
    return response.json();
}

export async function getControlCenterStats() {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/control-center`, {
        headers: {
            "Authorization": `Bearer ${session.accessToken}`
        },
        next: { revalidate: 300 }
    });
    return response.json();
}

export async function updateControlCenterSettings(data) {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/control-center/settings`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.accessToken}`
        },
        body: JSON.stringify(data)
    });
    return response.json();
}

export async function registerInstitute(data) {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");
    
    const targetUrl = `${API_BASE_URL}/institute/register`;

    const response = await fetch(targetUrl, {
        method: "POST",
        headers: { 
            "Authorization": `Bearer ${session.accessToken}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });
    
    if (!response.ok) {
       const err = await response.json().catch(() => ({}));
       return { success: false, error: `Error ${response.status} from ${targetUrl}: ${err.detail || "Registration failed"}` };
    }
    
    const result = await response.json();
    return { success: true, ...result };
}


export async function getMyInstitute() {
    const session = await auth();
    if (!session) return null;

    const response = await fetch(`${API_BASE_URL}/institute/me`, {
        headers: { "Authorization": `Bearer ${session.accessToken}` },
        next: { revalidate: 300 },
    });

    if (!response.ok) return null;
    return response.json();
}

export async function joinInstitute(inviteCode) {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/join?invite_code=${inviteCode}`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${session.accessToken}` },
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || "Failed to join institute");
    }

    return response.json();
}

export async function getJoinRequests() {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/requests`, {
        headers: { "Authorization": `Bearer ${session.accessToken}` },
        next: { revalidate: 300 }
    });

    if (!response.ok) return [];
    return response.json();
}

export async function handleJoinRequest(requestId, action) {
    const session = await auth();
    if (!session) throw new Error("Unauthorized");

    const response = await fetch(`${API_BASE_URL}/institute/requests/${requestId}/${action}`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${session.accessToken}` },
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || `Failed to ${action} request`);
    }

    return response.json();
}