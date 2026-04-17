import { auth } from "@/auth";

const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://gradvaly.com/api/v1";

export const checkUser = async (skipDB = false) => {
    const session = await auth();
    
    if (!session || !session.user || !session.user.email) {
        return null;
    }

    // Fast path: Return session data without DB query
    if (skipDB) {
        return {
            id: session.user.id,
            email: session.user.email,
            name: session.user.name,
            image: session.user.image,
            plan: session.user.plan,
            accessToken: session.accessToken,
        };
    }

    // Slow path: Full user fetch from backend (SQLAlchemy)
    try {
        const response = await fetch(`${API_BASE_URL}/user/me`, {
            keepalive: true,
            headers: {
                "Authorization": `Bearer ${session.accessToken}`,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) {
            console.error(`[checkUser] Backend fetch failed: ${response.status}`);
            return null;
        }

        const user = await response.json();
        return {
            ...user,
            image: user.imageUrl || null, // Map backend imageUrl to image
            accessToken: session.accessToken
        };

    } catch (error) {
        console.error("[checkUser] Error fetching user from backend:", error);
        return null; 
    }
};