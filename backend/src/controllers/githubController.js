import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getCache, setCache } from '../utils/cache.js';

const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

// @desc    Fetch public GitHub profile and repositories
// @route   GET /api/v1/github/:username
// @access  Private
export const getGitHubProfile = asyncHandler(async (req, res) => {
  const username = String(req.params.username || '').trim();
  if (!GITHUB_USERNAME_REGEX.test(username)) {
    return res.status(400).json(new ApiResponse(400, null, 'Invalid GitHub username'));
  }

  const cacheKey = `github:${username.toLowerCase()}`;
  const cached = await getCache(cacheKey);
  if (cached) {
    return res.status(200).json(new ApiResponse(200, cached, 'GitHub profile fetched (cached)'));
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'CodeMandli-App',
  };

  try {
    const [userResp, reposResp] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers,
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=6`, {
        headers,
        signal: AbortSignal.timeout(8000),
      }),
    ]);

    if (userResp.status === 404) {
      return res.status(404).json(new ApiResponse(404, null, 'GitHub user not found'));
    }
    if (!userResp.ok) {
      return res
        .status(502)
        .json(new ApiResponse(502, null, 'GitHub API is currently unavailable or rate-limited'));
    }

    const ghUser = await userResp.json();
    const ghRepos = reposResp.ok ? await reposResp.json() : [];

    const payload = {
      login: ghUser.login,
      name: ghUser.name || ghUser.login,
      avatarUrl: ghUser.avatar_url,
      bio: ghUser.bio || '',
      publicRepos: ghUser.public_repos || 0,
      followers: ghUser.followers || 0,
      following: ghUser.following || 0,
      htmlUrl: ghUser.html_url,
      repos: Array.isArray(ghRepos)
        ? ghRepos.slice(0, 6).map((repo) => ({
            id: repo.id,
            name: repo.name,
            description: repo.description || '',
            language: repo.language || '',
            stargazersCount: repo.stargazers_count || 0,
            forksCount: repo.forks_count || 0,
            htmlUrl: repo.html_url,
            updatedAt: repo.updated_at,
          }))
        : [],
    };

    await setCache(cacheKey, payload, 900);
    return res.status(200).json(new ApiResponse(200, payload, 'GitHub profile fetched'));
  } catch {
    return res.status(502).json(new ApiResponse(502, null, 'Could not reach GitHub API'));
  }
});
