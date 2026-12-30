// Changes what is shown on the page. Elements come from elements.js, their content from components.js
import { userProfile, repositoriesList } from './elements.js';
import { createLoader, createUserCard, createRepositoryItem } from './components.js';

export const clearResults = () => {
    userProfile.empty();
    repositoriesList.empty();
};

export const showUserLoading = () => {
    clearResults();
    userProfile.append(createLoader());
};

export const displayUser = (user) => {
    userProfile.empty().append(createUserCard(user));
};

export const displayUserMessage = (message) => {
    userProfile.empty().append($('<p>').addClass('error').text(message));
};

export const showRepositoriesLoading = () => {
    repositoriesList.empty().append($('<li>').addClass('loader-item').append(createLoader()));
};

export const displayRepositories = (repositories) => {
    repositoriesList.empty();

    if (repositories.length === 0) {
        repositoriesList.append($('<li>').addClass('empty-state').text('This user has no public repositories.'));
        return;
    }

    repositories.forEach((repo) => repositoriesList.append(createRepositoryItem(repo)));
};

export const displayRepositoriesMessage = (message) => {
    repositoriesList.empty().append($('<li>').addClass('error').text(message));
};
