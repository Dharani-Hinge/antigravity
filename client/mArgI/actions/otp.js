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

export async function sendOTP(email) {
    try {
        return await publicApiFetch("/auth/send-otp", {
            method: "POST",
            body: JSON.stringify({ email }),
        });
    } catch (error) {
        throw new Error(error.message);
    }
}

export async function verifyOTPAndRegister(formData, otp) {
    try {
        return await publicApiFetch("/auth/register", {
            method: "POST",
            body: JSON.stringify({ ...formData, otp }),
        });
    } catch (error) {
        throw new Error(error.message);
    }
}
