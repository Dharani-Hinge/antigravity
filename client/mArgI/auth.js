import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"

const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://gradvaly.com/api/v1";

export const { handlers, signIn, signOut, auth } = NextAuth({
  pages: {
    signIn: "/sign-in",
    error: "/sign-in", // Redirect errors back to sign-in
  },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt" },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        try {
          const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: credentials.email,
              password: credentials.password,
            }),
          });

          const result = await response.json();

          if (!response.ok) {
            return null;
          }

          const userData = result.user || result;

          return {
            id: userData.id,
            email: userData.email,
            name: userData.name,
            image: userData.imageUrl || null,
            plan: userData.plan,
            onboarded: userData.onboarded,
            role: userData.role,
            instituteId: userData.instituteId,
            accessToken: result.access_token || result.accessToken
          };
        } catch (error) {
          console.error("[AUTH-CALLBACK] Error calling backend login:", error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
        if (user) {
            if (user.accessToken) token.accessToken = user.accessToken;
            token.userId = user.id || token.userId;
            token.role = user.role || token.role;
            token.instituteId = user.instituteId || token.instituteId ;
            token.sub = user.id || token.sub;
            token.email = user.email || token.email;
            token.name = user.name || token.name;
            
            if (user.image) {
                token.picture = (user.image.startsWith("data:image/")) 
                    ? `/api/v1/user/${token.userId}/avatar?t=${Date.now()}` 
                    : user.image;
            }
            
            token.plan = user.plan || token.plan;
            token.onboarded = (user.onboarded !== undefined) ? user.onboarded : token.onboarded;
            if (user.githubToken) token.githubToken = user.githubToken;
            token.lastChecked = Date.now();
        }

        // Manual update (e.g. after connecting GitHub)
        if (trigger === "update" && token.accessToken) {
            try {
                const backendUrl = API_BASE_URL;
                console.log(`[AUTH-UPDATE] Syncing from: ${backendUrl}`);
                
                if (token.accessToken) {
                  const response = await fetch(`${backendUrl}/user/me`, {
                      headers: { "Authorization": `Bearer ${token.accessToken}` },
                      signal: AbortSignal.timeout(5000), // 5s timeout
                  });
                  
                  if (response.ok) {
                      const userData = await response.json();
                      token.role = userData.role || token.role;
                      token.instituteId = userData.instituteId || token.instituteId;
                      token.githubToken = userData.githubToken || token.githubToken;
                      token.plan = userData.plan || token.plan;
                      token.onboarded = userData.onboarded ?? token.onboarded;
                      if (userData.name) token.name = userData.name;
                      if (userData.imageUrl) token.picture = userData.imageUrl;
                  } else {
                      console.warn(`[AUTH-UPDATE] Backend returned ${response.status}`);
                  }
                }
            } catch (error) {
                console.error("[AUTH-UPDATE] Sync failure:", error.message);
            }
            
            // Also merge any data passed to update() manually
            if (session) {
                if (session.plan) token.plan = session.plan;
                if (session.onboarded !== undefined) token.onboarded = session.onboarded;
                if (session.name) token.name = session.name;
                if (session.githubToken) token.githubToken = session.githubToken;
            }
        }

        return token;
    },
    async session({ session, token }) {
        if (token && session.user) {
            session.accessToken = token.accessToken;
            session.user.id = token.userId;
            session.user.role = token.role;
            session.user.instituteId = token.instituteId;
            session.user.plan = token.plan;
            session.user.email = token.email;
            session.user.name = token.name;
            session.user.image = token.picture || null;
            session.user.onboarded = token.onboarded;
            session.githubToken = token.githubToken;
        }
        return session;
    },
    authorized() {
        return true;
    },
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        try {
          const idToken = account.id_token;
          if (!idToken) {
            console.error("[GOOGLE-SIGN-IN] No id_token from Google");
            return false;
          }

          const response = await fetch(`${API_BASE_URL}/auth/google-oauth`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id_token: idToken }),
          });
          
          if (!response.ok) {
            const error = await response.json();
            console.error("[GOOGLE-SIGN-IN] Backend error:", error);
            return false;
          }

          const result = await response.json();
          const backendUser = result.user;

          user.id = backendUser.id;
          user.plan = backendUser.plan;
          user.onboarded = backendUser.onboarded;
          user.role = backendUser.role;
          user.instituteId = backendUser.instituteId;
          user.image = backendUser.imageUrl || profile?.picture || user.image;
          user.accessToken = result.access_token;

          return true;
        } catch (error) {
          console.error("[GOOGLE-SIGN-IN] Error syncing with backend:", error);
          return false;
        }
      }
      return true;
    },
  },
})
