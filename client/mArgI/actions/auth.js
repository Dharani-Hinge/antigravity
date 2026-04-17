"use server"

const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://gradvaly.com/api/v1";


async function publicApiFetch(endpoint, options = {}) {
    const targetUrl = `${API_BASE_URL}${endpoint}`;
    const response = await fetch(targetUrl, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || "Request failed");
    return result;
}

export async function sendPasswordResetOTP(email) {
    try {
        return await publicApiFetch("/auth/send-password-reset-otp", {
            method: "POST",
            body: JSON.stringify({ email }),
        });
    } catch (error) {
        return { error: error.message };
    }
}

export async function verifyPasswordResetOTP(email, otp) {
    try {
        return await publicApiFetch("/auth/verify-password-reset-otp", {
            method: "POST",
            body: JSON.stringify({ email, otp }),
        });
    } catch (error) {
        return { error: error.message };
    }
}

export async function resetPasswordWithOTP(email, otp, password) {
    try {
        return await publicApiFetch("/auth/reset-password", {
            method: "POST",
            body: JSON.stringify({ email, otp, password }),
        });
    } catch (error) {
        return { error: error.message };
    }
}
