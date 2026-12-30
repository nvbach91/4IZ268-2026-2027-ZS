// All requests to the GitHub API. AJAX is done with jQuery, as the assignment asks.
import { BASE_API_URL, CLIENT_ID, CLIENT_SECRET, REPOSITORIES_PER_PAGE } from './config.js';

// Client credentials are sent as query parameters, only when they are filled in
const authParams = () => (CLIENT_ID && CLIENT_SECRET ? { client_id: CLIENT_ID, client_secret: CLIENT_SECRET } : {});

// One GET request to the GitHub API. Resolves with the parsed JSON, rejects with the jqXHR on failure
const githubGet = (path, data = {}) =>
    $.ajax({
        url: `${BASE_API_URL}${path}`,
        method: 'GET',
        dataType: 'json',
        headers: { Accept: 'application/vnd.github+json' },
        data: { ...data, ...authParams() },
    });

// GET /users/{username}
// Resolves with the user object (404 = user does not exist)
export const fetchUser = (username) => githubGet(`/users/${encodeURIComponent(username)}`);

// GET /users/{username}/repos
// Resolves with an array of the user's repositories
export const fetchRepositories = (username) =>
    githubGet(`/users/${encodeURIComponent(username)}/repos`, {
        sort: 'updated',
        per_page: REPOSITORIES_PER_PAGE,
    });
