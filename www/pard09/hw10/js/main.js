// Entry point of the app: listens to the search form and runs the search
import { searchForm, searchInput } from './elements.js';
import { fetchUser, fetchRepositories } from './network.js';
import {
    clearResults,
    showUserLoading,
    displayUser,
    displayUserMessage,
    showRepositoriesLoading,
    displayRepositories,
    displayRepositoriesMessage,
} from './renders.js';
import { getErrorMessage } from './utils.js';

// Every search gets a new id, so a slow response to an older search cannot overwrite a newer one
let latestSearchId = 0;

// Looks up the user, shows the profile, then loads and shows the repositories
const searchUser = async (username) => {
    const searchId = ++latestSearchId;
    const isLatestSearch = () => searchId === latestSearchId;

    if (!username) {
        clearResults();
        displayUserMessage('Please enter a GitHub username.');
        return;
    }

    showUserLoading();

    let user;
    try {
        user = await fetchUser(username);
    } catch (err) {
        console.error(err);
        if (isLatestSearch()) displayUserMessage(getErrorMessage(err));
        return;
    }
    if (!isLatestSearch()) return;

    displayUser(user);
    showRepositoriesLoading();

    try {
        const repositories = await fetchRepositories(user.login);
        if (isLatestSearch()) displayRepositories(repositories);
    } catch (err) {
        console.error(err);
        if (isLatestSearch()) displayRepositoriesMessage(getErrorMessage(err));
    }
};

const init = () => {
    // search without reloading the page
    searchForm.on('submit', (event) => {
        event.preventDefault();
        searchUser(searchInput.val().trim());
    });
};

// Modules run after the page is parsed, so the elements already exist here
init();
