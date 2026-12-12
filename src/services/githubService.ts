import type { GithubStat, Repository } from "../types/portfolio";

export interface GithubProfileData {
  name: string;
  avatarUrl: string;
  repositories: Repository[];
  stats: GithubStat[];
}

interface GithubUserResponse {
  login: string;
  name: string | null;
  avatar_url: string | null;
  public_repos: number;
  followers: number;
}

interface GithubRepoResponse {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
}

/** The backend accepts at most this many repositories per portfolio. */
export const MAX_REPOSITORIES = 12;

/** Username from "https://github.com/user", "github.com/user/repo" or "user". Null if invalid. */
export function githubUsername(profileUrl: string): string | null {
  const trimmedUrl = profileUrl.trim();
  if (!trimmedUrl) return null;

  try {
    const url = new URL(
      trimmedUrl.startsWith("http") ? trimmedUrl : `https://${trimmedUrl}`
    );
    if (url.hostname !== "github.com" && url.hostname !== "www.github.com") {
      throw new Error();
    }
    return url.pathname.split("/").filter(Boolean)[0] || null;
  } catch {
    return /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(trimmedUrl) ? trimmedUrl : null;
  }
}

/** Stable cache key for a profile (case-insensitive username). */
export function githubKey(profileUrl: string): string | null {
  return githubUsername(profileUrl)?.toLowerCase() ?? null;
}

async function githubFetch(url: string, notFoundMessage: string): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("Can't reach GitHub. Check your connection and try again.");
  }
  if (response.ok) return response;
  if (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0") {
    throw new Error("GitHub rate limit reached. Please try again in a few minutes.");
  }
  throw new Error(response.status === 404 ? notFoundMessage : "GitHub request failed. Please try again.");
}

export async function fetchGithubProfile(
  profileUrl: string
): Promise<GithubProfileData> {
  const username = githubUsername(profileUrl);
  if (!username) {
    throw new Error("Please enter a valid GitHub profile URL or username.");
  }

  const userResponse = await githubFetch(
    `https://api.github.com/users/${username}`,
    "GitHub user not found."
  );
  const user: GithubUserResponse = await userResponse.json();

  const reposResponse = await githubFetch(
    `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`,
    "Failed to fetch GitHub repositories."
  );
  const repos: GithubRepoResponse[] = await reposResponse.json();

  const totalStars = repos.reduce(
    (total, repo) => total + repo.stargazers_count,
    0
  );

  const repositories: Repository[] = repos
    .map((repo) => ({
      name: repo.name,
      language: repo.language || "Unknown",
      stars: repo.stargazers_count,
      url: repo.html_url,
      description: (repo.description ?? "").slice(0, 300),
    }))
    .sort((a, b) => b.stars - a.stars)
    .slice(0, MAX_REPOSITORIES);

  const stats: GithubStat[] = [
    {
      label: "Public repositories",
      value: user.public_repos.toLocaleString(),
    },
    {
      label: "Followers",
      value: user.followers.toLocaleString(),
    },
    {
      label: "Total stars",
      value: totalStars.toLocaleString(),
    },
  ];

  const resolvedName = (user.name || user.login || username).trim();
  const resolvedAvatarUrl =
    typeof user.avatar_url === "string" && /^https?:\/\//i.test(user.avatar_url.trim())
      ? user.avatar_url.trim()
      : "";

  return {
    name: resolvedName,
    avatarUrl: resolvedAvatarUrl,
    repositories,
    stats,
  };
}