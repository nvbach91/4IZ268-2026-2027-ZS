// Settings of the app
export const BASE_API_URL = 'https://api.github.com';

// Register an OAuth app on GitHub (Settings > Developer settings > OAuth Apps)
// and paste its Client ID and Client Secret here.
// If they are left empty, the API is called without credentials (lower rate limit).
export const CLIENT_ID = '';
export const CLIENT_SECRET = '';

// How many repositories to load for one user (GitHub allows up to 100 per page)
export const REPOSITORIES_PER_PAGE = 100;
