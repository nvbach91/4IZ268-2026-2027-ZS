/**
 * Git The Hub
 */
// It is best practice to create variables and functions under one object to avoid global polution

// INSERT CLIENT ID FROM GITHUB
const CLIENT_ID = '';
// INSERT CLIENT SECRET FROM GITHUB
const CLIENT_SECRET = '';

const BASE_API_URL = 'https://api.github.com';

const searchForm = $('#search-form');
const usernameInput = searchForm.find('input[name="username"]');
const submitButton = searchForm.find('button');
const userProfileContainer = $('#user-profile');
const repositoriesSection = $('#repositories-section');
const repositoriesInfo = $('#repositories-info');
const repositoriesList = $('#repositories');

let isLoading = false;

const apiRequest = (path, data = {}) => {
  const settings = {
    url: `${BASE_API_URL}${path}`,
    method: 'GET',
    dataType: 'json',
    data,
    headers: { Accept: 'application/vnd.github+json' },
  };
  if (CLIENT_ID && CLIENT_SECRET) {
    settings.headers.Authorization = `Basic ${btoa(`${CLIENT_ID}:${CLIENT_SECRET}`)}`;
  }
  return $.ajax(settings);
};

const fetchUser = (username) => apiRequest(`/users/${encodeURIComponent(username)}`);

// a function that fetches repositories of users based on their username
const fetchRepositories = (userLogin) =>
  apiRequest(`/users/${encodeURIComponent(userLogin)}/repos`, { per_page: 100, sort: 'updated' });

const createLoader = () => $('<div class="loader"></div>');

const showMessage = (container, text, isError = false) => {
  container.empty().append($('<p>').addClass('message').toggleClass('error', isError).text(text));
};

const formatDate = (isoDate) => new Date(isoDate).toLocaleDateString('cs-CZ');

const createRow = (label, value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return $('<tr>').append($('<th>').text(label), $('<td>').text(value));
};

// render the user's information
const displayUser = (user) => {
  const avatar = $('<img>', {
    class: 'user-avatar',
    src: user.avatar_url,
    alt: `Avatar of ${user.login}`,
  });

  const table = $('<table>').append(
    createRow('Login', user.login),
    createRow('Bio', user.bio),
    createRow('Location', user.location),
    createRow('Company', user.company),
    createRow('Email', user.email),
    createRow('Blog', user.blog),
    createRow('Followers', user.followers),
    createRow('Following', user.following),
    createRow('Public repos', user.public_repos),
    createRow('Registered', formatDate(user.created_at))
  );

  const profileLink = $('<a>', {
    class: 'user-link',
    href: user.html_url,
    target: '_blank',
    rel: 'noopener noreferrer',
    text: 'View profile on GitHub',
  });

  const info = $('<div class="user-info">').append($('<h2>').text(user.name || user.login), table, profileLink);

  userProfileContainer.empty().append($('<div class="user">').append(avatar, info));
};

const displayRepositories = (repositories) => {
  repositoriesList.empty();

  if (!repositories.length) {
    repositoriesInfo.text('This user has no public repositories.');
    return;
  }

  repositoriesInfo.text(`Showing ${repositories.length} repositories`);

  const items = repositories.map((repo) => {
    const link = $('<a>', {
      href: repo.html_url,
      target: '_blank',
      rel: 'noopener noreferrer',
      text: repo.name,
    });
    const meta = $('<span class="repository-meta">').text(
      `${repo.language || 'n/a'} · ★ ${repo.stargazers_count} · updated ${formatDate(repo.updated_at)}`
    );
    return $('<li class="repository">').append(link, meta);
  });

  repositoriesList.append(items);
};

const setLoading = (loading) => {
  isLoading = loading;
  usernameInput.prop('disabled', loading);
  submitButton.prop('disabled', loading);
};

const getErrorMessage = (jqXHR, username) => {
  if (jqXHR.status === 404) {
    return `User "${username}" was not found.`;
  }
  if (jqXHR.status === 403 || jqXHR.status === 429) {
    return 'GitHub API rate limit exceeded. Try again later.';
  }
  return 'Something went wrong while contacting GitHub. Try again later.';
};

const searchUser = async (username) => {
  setLoading(true);
  repositoriesSection.hide();
  repositoriesList.empty();
  repositoriesInfo.empty();
  userProfileContainer.empty().append(createLoader());

  let user;
  try {
    user = await fetchUser(username);
    displayUser(user);
  } catch (jqXHR) {
    console.error(jqXHR);
    showMessage(userProfileContainer, getErrorMessage(jqXHR, username), jqXHR.status !== 404);
    setLoading(false);
    return;
  }

  repositoriesSection.show();
  repositoriesInfo.empty().append(createLoader());
  try {
    const repositories = await fetchRepositories(user.login);
    displayRepositories(repositories);
  } catch (jqXHR) {
    console.error(jqXHR);
    showMessage(repositoriesInfo, 'Repositories could not be loaded.', true);
  } finally {
    setLoading(false);
  }
};

const init = () => {
  searchForm.on('submit', (e) => {
    e.preventDefault();
    const username = usernameInput.val().trim();
    if (!username || isLoading) {
      return;
    }
    searchUser(username);
  });
  usernameInput.trigger('focus');
};

// wait for the page to load, then execute the main processes
$(document).ready(() => {
  init();
});
