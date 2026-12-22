// /**
//  * Git The Hub
//  */
// // It is best practice to create variables and functions under one object to avoid global polution

const App = {};
App.token = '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';
App.baseApiUrl = 'https://api.github.com';

App.getHeaders = () => {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  if (App.token && App.token.trim() !== '') {
    headers.Authorization = `Bearer ${App.token.trim()}`;
  }

  return headers;
};

App.escapeHtml = (value) => {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  return $('<div>').text(String(value)).html();
};

App.fetchUser = (username) => {
  const $userProfile = $('#user-profile');
  const $repositories = $('#repositories');

  $('#repo-count').remove();
  $repositories.empty();
  $userProfile.html('<div class="loader"></div>');

  $.ajax({
    url: `${App.baseApiUrl}/users/${encodeURIComponent(username)}`,
    method: 'GET',
    headers: App.getHeaders(),
  })
    .done((user) => {
      App.renderUser(user);
      App.fetchRepositories(user.login);
    })
    .fail((jqXHR) => {
      if (jqXHR.status === 404) {
        $userProfile.html('<p class="error-message">User not found</p>');
      } else if (jqXHR.status === 403) {
        $userProfile.html(
          '<p class="error-message">API rate limit exceeded. Please add a GitHub Personal Access Token in js/main.js.</p>'
        );
      } else if (jqXHR.status === 401) {
        $userProfile.html(
          '<p class="error-message">Invalid GitHub Personal Access Token in js/main.js.</p>'
        );
      } else {
        $userProfile.html('<p class="error-message">Failed to fetch user data.</p>');
      }
    });
};

App.renderUser = (user) => {
  const $userProfile = $('#user-profile');

  const registeredDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString('cs-CZ')
    : '-';

  const displayName = App.escapeHtml(user.name || user.login);
  const login = App.escapeHtml(user.login);
  const companyOrBio = App.escapeHtml(user.company);
  const location = App.escapeHtml(user.location);
  const description = App.escapeHtml(user.bio);
  const email = App.escapeHtml(user.email);
  const followers = user.followers !== undefined && user.followers !== null ? user.followers : 0;
  const profileUrl = App.escapeHtml(user.html_url);
  const avatarUrl = App.escapeHtml(user.avatar_url);

  const profileHtml = `
    <div class="profile-card">
      <div class="profile-sidebar">
        <img class="profile-avatar" src="${avatarUrl}" alt="${login}" />
        <h3 class="profile-name">${displayName}</h3>
        <a class="profile-btn" href="${profileUrl}" target="_blank" rel="noopener noreferrer">View profile</a>
      </div>
      <div class="profile-details">
        <table class="profile-table">
          <tbody>
            <tr>
              <th>Login</th>
              <td>${login}</td>
            </tr>
            <tr>
              <th>Bio</th>
              <td>${companyOrBio}</td>
            </tr>
            <tr>
              <th>Location</th>
              <td>${location}</td>
            </tr>
            <tr>
              <th>Description</th>
              <td>${description}</td>
            </tr>
            <tr>
              <th>Email</th>
              <td>${email}</td>
            </tr>
            <tr>
              <th>Followers</th>
              <td>${followers}</td>
            </tr>
            <tr>
              <th>Registered</th>
              <td>${registeredDate}</td>
            </tr>
            <tr>
              <td colspan="2" class="profile-link-cell">
                <a href="${profileUrl}" target="_blank" rel="noopener noreferrer">${profileUrl}</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  $userProfile.html(profileHtml);
};

App.fetchRepositories = (username) => {
  const $repositories = $('#repositories');
  $repositories.html('<li class="loader-item"><div class="loader"></div></li>');

  $.ajax({
    url: `${App.baseApiUrl}/users/${encodeURIComponent(username)}/repos`,
    method: 'GET',
    headers: App.getHeaders(),
  })
    .done((repositories) => {
      App.renderRepositories(repositories);
    })
    .fail(() => {
      $repositories.html('<li class="error-message">Failed to load repositories.</li>');
    });
};

App.renderRepositories = (repositories) => {
  const $repositories = $('#repositories');
  $('#repo-count').remove();
  $repositories.empty();

  $repositories.before(
    `<p id="repo-count">This user has ${repositories.length} repositories</p>`
  );

  if (!repositories.length) {
    $repositories.append('<li class="repo-empty">No public repositories found.</li>');
    return;
  }

  repositories.forEach((repo) => {
    const repoName = App.escapeHtml(repo.name);
    const repoApiUrl = App.escapeHtml(repo.url);
    const repoHtmlUrl = App.escapeHtml(repo.html_url);

    $repositories.append(`
      <li class="repo-item">
        <span class="repo-name">${repoName}</span>
        <a class="repo-url" href="${repoHtmlUrl}" target="_blank" rel="noopener noreferrer">${repoApiUrl}</a>
      </li>
    `);
  });
};

App.init = () => {
  $('#search-form').on('submit', (e) => {
    e.preventDefault();
    const username = $('#search-form input[name="username"]').val().trim();

    if (!username) {
      $('#repo-count').remove();
      $('#repositories').empty();
      $('#user-profile').html('<p class="error-message">Please enter a GitHub username.</p>');
      return;
    }

    App.fetchUser(username);
  });
};

$(document).ready(() => {
  App.init();
});