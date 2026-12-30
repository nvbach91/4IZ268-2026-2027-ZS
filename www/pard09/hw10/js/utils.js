// Helpers that do not touch the page

// Turns a failed AJAX request into a message for the user
export const getErrorMessage = (jqXHR) => {
    if (jqXHR.status === 404) return 'User not found';
    if (jqXHR.status === 403) return 'GitHub API limit reached or access denied. Please try again later.';
    return 'Could not load data from GitHub. Please try again.';
};

// e.g. "2011-01-25T18:44:36Z" -> "1/25/2011"
export const formatDate = (isoDate) => new Date(isoDate).toLocaleDateString('en-US');
