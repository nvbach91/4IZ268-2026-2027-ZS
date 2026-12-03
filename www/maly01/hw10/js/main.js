/**
 * Git The Hub
 */
// It is best practice to create variables and functions under one object to avoid global polution
const App = {};

// GitHub už nepodporuje client_id/client_secret v URL parametrech a secret navíc
// nesmí být ve veřejném JavaScriptu. Veřejná data uživatelů a repozitářů jdou
// načíst i bez autentizace (limit 60 požadavků za hodinu z jedné IP adresy).
App.baseApiUrl = 'https://api.github.com';

App.isLoading = false;

// render the user's information
App.renderUser = (user) => {
  const createdAt = new Date(user.created_at).toLocaleDateString('cs-CZ');

  const rows = [
    ['Login', user.login],
    ['Bio', user.bio],
    ['Location', user.location],
    ['Company', user.company],
    ['Email', user.email],
    ['Followers', user.followers],
    ['Following', user.following],
    ['Public repos', user.public_repos],
    ['Registered', createdAt],
  ];

  const $table = $('<table>').addClass('user-info');
  rows.forEach(([label, value]) => {
    const $row = $('<tr>')
      .append($('<th>').text(label))
      .append($('<td>').text(value === null || value === '' ? '—' : value));
    $table.append($row);
  });

  const $profileLink = $('<a>')
    .addClass('profile-link')
    .attr({ href: user.html_url, target: '_blank', rel: 'noopener' })
    .text('View profile on GitHub');

  const $avatar = $('<img>')
    .addClass('avatar')
    .attr({ src: user.avatar_url, alt: `Avatar of ${user.login}` });

  const $card = $('<div>').addClass('user-card')
    .append($('<div>').addClass('user-avatar').append($avatar, $profileLink))
    .append($('<div>').addClass('user-details')
      .append($('<h2>').text(user.name || user.login))
      .append($table));

  App.$userProfile.empty().append($card);
};

// render the list of repositories
App.renderRepositories = (repositories) => {
  App.$repositories.empty();

  if (repositories.length === 0) {
    App.$repositories.append($('<li>').addClass('empty').text('This user has no public repositories.'));
    return;
  }

  // všechny položky vložíme do DOM najednou
  const items = repositories.map((repo) => {
    const $link = $('<a>')
      .attr({ href: repo.html_url, target: '_blank', rel: 'noopener' })
      .text(repo.name);
    const $meta = $('<span>').addClass('repo-meta')
      .text(`${repo.language || 'Unknown'} · ★ ${repo.stargazers_count}`);
    return $('<li>').addClass('repo').append($link, $meta);
  });
  App.$repositories.append(items);
};

App.showMessage = (text) => {
  App.$userProfile.empty().append($('<p>').addClass('message').text(text));
  App.$repositories.empty();
};

App.showLoader = ($container) => {
  $container.empty().append($('<div>').addClass('loader'));
};

// a function that fetches the user based on the username
App.fetchUser = (username) => {
  return $.ajax({
    url: `${App.baseApiUrl}/users/${encodeURIComponent(username)}`,
    method: 'GET',
  });
};

// a function that fetches repositories of users based on their username
App.fetchRepositories = (username) => {
  return $.ajax({
    url: `${App.baseApiUrl}/users/${encodeURIComponent(username)}/repos`,
    method: 'GET',
    data: { per_page: 100, sort: 'updated' },
  });
};

App.search = async (username) => {
  // dokud běží požadavek, nepovolíme další
  if (App.isLoading) {
    return;
  }
  App.isLoading = true;
  App.$submitButton.prop('disabled', true);
  App.$repositories.empty();
  App.showLoader(App.$userProfile);

  try {
    const user = await App.fetchUser(username);
    App.renderUser(user);

    App.showLoader(App.$repositories);
    const repositories = await App.fetchRepositories(user.login);
    App.renderRepositories(repositories);
  } catch (err) {
    console.error(err);
    if (err.status === 404) {
      App.showMessage(`User "${username}" was not found.`);
    } else if (err.status === 403 || err.status === 429) {
      App.showMessage('GitHub API limit reached. Please try again later.');
    } else {
      App.showMessage('Something went wrong. Please try again.');
    }
  } finally {
    App.isLoading = false;
    App.$submitButton.prop('disabled', false);
  }
};

App.init = () => {
  App.$form = $('#search-form');
  App.$input = App.$form.find('input[name="username"]');
  App.$submitButton = App.$form.find('button');
  App.$userProfile = $('#user-profile');
  App.$repositories = $('#repositories');

  App.$form.on('submit', (e) => {
    e.preventDefault();
    const username = App.$input.val().trim();
    if (!username) {
      App.showMessage('Please enter a username.');
      return;
    }
    App.search(username);
  });
};

// wait for the page to load, then execute the main processes
$(document).ready(() => {
  App.init();
});
