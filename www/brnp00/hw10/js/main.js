/**
 * Git The Hub
 */

// INSERT CLIENT ID FROM GITHUB
const CLIENT_ID = 'Ov23lidx8hHufHTz9tGj';
// INSERT CLIENT SECRET FROM GITHUB
const CLIENT_SECRET = 'e50c8811fb671db631c8e0c488da9441092dfd3f';

const BASE_API_URL = 'https://api.github.com';

// elementy vybereme jen jednou při inicializaci
const searchForm = $('#search-form');
const userProfileContainer = $('#user-profile');
const repositoriesContainer = $('#repositories');

// pokud jsou vyplněné údaje z OAuth aplikace, přidáme je do URL jako parametry
const getAuthParams = () => {
  if (CLIENT_ID === '...' || CLIENT_SECRET === '...') {
    return '';
  }
  return `client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}`;
};

// načte informace o uživateli (GET /users/{username})
const fetchUser = async (username) => {
  const url = `${BASE_API_URL}/users/${encodeURIComponent(username)}?${getAuthParams()}`;
  const data = await $.ajax({ url: url, method: 'GET' });
  return { data: data };
};

// načte repozitáře uživatele (GET /users/{username}/repos)
const fetchRepositories = async (userLogin) => {
  const url = `${BASE_API_URL}/users/${encodeURIComponent(userLogin)}/repos?per_page=100&${getAuthParams()}`;
  const data = await $.ajax({ url: url, method: 'GET' });
  return { data: data };
};

// vytvoří jeden řádek tabulky s informací (např. Login | egoist)
// data z API vkládáme přes .text(), ne jako HTML - nemáme nad nimi kontrolu
const createInfoRow = (label, value) => {
  const row = $('<div>').addClass('info-row');
  const labelElement = $('<span>').addClass('info-label').text(label);
  const valueElement = $('<span>').addClass('info-value').text(value || '-');
  row.append(labelElement, valueElement);
  return row;
};

const displayUser = (user) => {
  const registered = new Date(user.created_at).toLocaleDateString('cs-CZ');

  const header = $('<div>').addClass('user-header').text(user.login.toUpperCase());

  const avatar = $('<img>').addClass('user-avatar').attr({
    src: user.avatar_url,
    alt: user.login,
  });
  const profileButton = $('<a>').addClass('profile-button').attr({
    href: user.html_url,
    target: '_blank',
  }).text('View profile');
  const leftColumn = $('<div>').addClass('user-left').append(avatar, profileButton);

  const profileLink = $('<a>').attr({ href: user.html_url, target: '_blank' }).text(user.html_url);
  const linkRow = $('<div>').addClass('info-row').append(profileLink);

  const rightColumn = $('<div>').addClass('user-right').append(
    createInfoRow('Login', user.login),
    createInfoRow('Name', user.name),
    createInfoRow('Bio', user.bio),
    createInfoRow('Location', user.location),
    createInfoRow('Company', user.company),
    createInfoRow('Email', user.email),
    createInfoRow('Followers', user.followers),
    createInfoRow('Registered', registered),
    linkRow
  );

  const body = $('<div>').addClass('user-body').append(leftColumn, rightColumn);

  userProfileContainer.empty().append(header, body);
};

const displayRepositories = (repositories) => {
  repositoriesContainer.empty();

  const countText = $('<p>').addClass('repo-count')
    .text(`This user has ${repositories.length} public repositories`);
  repositoriesContainer.append(countText);

  // všechny položky nejdřív připravíme do pole a pak vložíme najednou
  const items = repositories.map((repo) => {
    const item = $('<li>').addClass('repo-item');
    const name = $('<span>').addClass('repo-name').text(repo.name);
    const link = $('<a>').attr({ href: repo.html_url, target: '_blank' }).text(repo.html_url);
    item.append(name, link);
    return item;
  });
  repositoriesContainer.append(items);
};

const showLoader = () => {
  userProfileContainer.empty().append($('<div>').addClass('loader'));
  repositoriesContainer.empty();
};

const showError = (message) => {
  userProfileContainer.empty().append($('<p>').addClass('error').text(message));
  repositoriesContainer.empty();
};

const searchUser = async (username) => {
  showLoader();
  try {
    const userResp = await fetchUser(username);
    displayUser(userResp.data);

    repositoriesContainer.append($('<div>').addClass('loader'));
    const repositoriesResp = await fetchRepositories(userResp.data.login);
    displayRepositories(repositoriesResp.data);
  } catch (err) {
    console.error(err);
    if (err.status === 404) {
      showError(`User "${username}" not found`);
    } else {
      showError('Something went wrong, please try again later');
    }
  }
};

const init = () => {
  searchForm.on('submit', (e) => {
    // zabráníme reloadu stránky
    e.preventDefault();
    const username = searchForm.find('input[name="username"]').val().trim();

    if (username === '') {
      showError('Please enter a username');
      return;
    }

    searchUser(username);
  });
};

// počkáme na načtení stránky a pak spustíme aplikaci
$(document).ready(() => {
  init();
});
