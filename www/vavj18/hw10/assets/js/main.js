/**
 * Git The Hub
 */
// It is best practice to create variables and functions under one object to avoid global polution
const App = {
  token: '',
  baseApiUrl: 'https://api.github.com',
};

App.ajax = (path) =>
  $.ajax({
    url: `${App.baseApiUrl}${path}`,
    method: 'GET',
    dataType: 'json',
    headers: App.token ? { Authorization: `Bearer ${App.token}` } : {},
  });

App.fetchUser = (username) => App.ajax(`/users/${encodeURIComponent(username)}`);

// a function that fetches repositories of users based on their username
App.fetchRepositories = (username) =>
  App.ajax(`/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`);

App.text = (value) => $('<div>').text(value ?? '-').html();

// render the user's information
App.renderUser = (user) => {
  const registered = new Date(user.created_at).toLocaleDateString('cs-CZ');
  const rows = [
    ['Login', user.login],
    ['Name', user.name],
    ['Bio', user.bio],
    ['Location', user.location],
    ['Company', user.company],
    ['Email', user.email],
    ['Followers', user.followers],
    ['Following', user.following],
    ['Public repos', user.public_repos],
    ['Registered', registered],
  ];
  const table = rows
    .map(([key, value]) => `<tr><th>${key}</th><td>${App.text(value)}</td></tr>`)
    .join('');

  App.userProfile.html(`
    <div class="user">
      <img class="avatar" src="${App.text(user.avatar_url)}" alt="${App.text(user.login)}" />
      <div class="user-info">
        <h2>${App.text(user.name || user.login)}</h2>
        <table>${table}</table>
        <a class="button" href="${App.text(user.html_url)}" target="_blank" rel="noopener">View profile</a>
      </div>
    </div>
  `);
};

App.renderRepositories = (repositories) => {
  App.repositoriesTitle.prop('hidden', false).text(`Repositories (${repositories.length})`);
  if (!repositories.length) {
    App.repositories.html('<li class="empty">This user has no public repositories</li>');
    return;
  }
  const items = repositories.map((repo) =>
    $('<li>').append(
      $('<a>', { href: repo.html_url, target: '_blank', rel: 'noopener', text: repo.name }),
      $('<span>', { class: 'repo-meta', text: `★ ${repo.stargazers_count}${repo.language ? ' · ' + repo.language : ''}` })
    )
  );
  App.repositories.empty().append(items);
};

App.showError = (xhr) => {
  let message = 'Something went wrong, try again later';
  if (xhr.status === 404) message = 'User not found';
  else if (xhr.status === 403 || xhr.status === 429) message = 'GitHub API rate limit exceeded, try again later';
  App.userProfile.html(`<p class="error">${message}</p>`);
};

App.search = async (username) => {
  App.repositories.empty();
  App.repositoriesTitle.prop('hidden', true);
  App.userProfile.html('<div class="loader"></div>');

  let user;
  try {
    user = await App.fetchUser(username);
  } catch (xhr) {
    App.showError(xhr);
    return;
  }
  App.renderUser(user);

  App.repositories.html('<div class="loader"></div>');
  try {
    const repositories = await App.fetchRepositories(user.login);
    App.renderRepositories(repositories);
  } catch (xhr) {
    App.repositories.html('<li class="error">Could not load repositories</li>');
  }
};

App.init = () => {
  App.userProfile = $('#user-profile');
  App.repositories = $('#repositories');
  App.repositoriesTitle = $('#repositories-title');

  $('#search-form').on('submit', (e) => {
    e.preventDefault();
    const username = $(e.target).find('input[name="username"]').val().trim();
    if (!username) {
      App.userProfile.html('<p class="error">Please enter a username</p>');
      return;
    }
    App.search(username);
  });
};

// wait for the page to load, then execute the main processes
$(document).ready(() => {
  App.init();
});
