"use client";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1";

export async function getGithubRepos(accessToken, githubToken) {
  if (!accessToken) throw new Error("No backend access token found");
  if (!githubToken) throw new Error("No GitHub token found");
  
  const response = await fetch(`${API_BASE_URL}/portfolio/github-repos`, {
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "x-github-token": githubToken,
    },
  });
  if (!response.ok) throw new Error("Failed to fetch GitHub repositories");
  return response.json();
}

export async function getPortfolioProjects(accessToken) {
  if (!accessToken || accessToken === "undefined") {
    console.error("[GET-PROJECTS] Missing or invalid token");
    return [];
  }
  try {
    const response = await fetch(`${API_BASE_URL}/portfolio/projects`, {
      headers: {
        "Authorization": `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) {
      console.error("[GET-PROJECTS] Backend error:", response.status);
      return [];
    }
    return response.json();
  } catch (error) {
    console.error("[GET-PROJECTS] Fetch error:", error);
    return [];
  }
}

export async function addProjectsToVault(accessToken, projects, githubToken) {
  const response = await fetch(`${API_BASE_URL}/portfolio/projects`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${accessToken}`,
      "x-github-token": githubToken,
    },
    body: JSON.stringify(projects),
  });
  if (!response.ok) throw new Error("Failed to add projects to vault");
  return response.json();
}

export async function deleteProjectFromVault(accessToken, projectId) {
  const response = await fetch(`${API_BASE_URL}/portfolio/projects/${projectId}`, {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
    },
  });
  if (!response.ok) throw new Error("Failed to delete project");
  return response.json();
}

export async function syncGithub(accessToken, code, redirectUri) {
  const url = `${API_BASE_URL}/portfolio/sync-github`;
  console.log(`[SYNC-GITHUB] Fetching: ${url}`);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ code, redirect_uri: redirectUri }),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[SYNC-GITHUB] Error ${response.status}:`, errorText);
      throw new Error(errorText || "Failed to sync GitHub account");
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error("[SYNC-GITHUB] Critical failure:", error);
    throw new Error(`Connection failed: ${error.message}`);
  }
}
