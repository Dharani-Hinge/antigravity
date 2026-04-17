import httpx
from typing import List, Dict, Any, Optional

class GitHubService:
    def __init__(self):
        self.base_url = "https://api.github.com"

    async def fetch_user_repos(self, access_token: str) -> List[Dict[str, Any]]:
        """Fetch all public repositories of the authenticated user."""
        headers = {
            "Authorization": f"token {access_token}",
            "Accept": "application/vnd.github.v3+json"
        }
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{self.base_url}/user/repos?sort=updated&per_page=100", headers=headers)
            if response.status_code != 200:
                print(f"[GITHUB-SERVICE] Error fetching repos: {response.text}")
                return []
            return response.json()

    async def get_repo_languages(self, access_token: str, owner: str, repo: str) -> List[str]:
        """Fetch languages used in a repository to use as tech stack tags."""
        headers = {
            "Authorization": f"token {access_token}",
            "Accept": "application/vnd.github.v3+json"
        }
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{self.base_url}/repos/{owner}/{repo}/languages", headers=headers)
            if response.status_code != 200:
                return []
            languages_dict = response.json()
            return list(languages_dict.keys())

    async def fetch_user_profile(self, access_token: str) -> Optional[Dict[str, Any]]:
        """Fetch the GitHub profile of the authenticated user."""
        headers = {
            "Authorization": f"token {access_token}",
            "Accept": "application/vnd.github.v3+json"
        }
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{self.base_url}/user", headers=headers)
            if response.status_code != 200:
                print(f"[GITHUB-SERVICE] Error fetching profile: {response.text}")
                return None
            return response.json()

    async def fetch_user_emails(self, access_token: str) -> List[Dict[str, Any]]:
        """Fetch emails of the authenticated user from GitHub."""
        headers = {
            "Authorization": f"token {access_token}",
            "Accept": "application/vnd.github.v3+json"
        }
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{self.base_url}/user/emails", headers=headers)
            if response.status_code != 200:
                return []
            return response.json()

github_service = GitHubService()
