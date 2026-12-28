const clientId = '';
const clientSecret = '';
const baseApiUrl = 'https://api.github.com';

const buildAuthQuery = () => {
  if (clientId && clientSecret) {
    return `?client_id=${clientId}&client_secret=${clientSecret}`;
  }
  return '';
};

const setStatus = (message) => {
  $('#status-message').text(message);
};

const showLoader = () => {
  $('#user-profile').html('<div class="loader"></div>');
  $('#repositories').empty();
};

const renderUser = (user) => {
  const name = user.name || user.login;
  const bio = user.bio ? `<p>${user.bio}</p>` : '';
  const location = user.location ? `<span>Location: ${user.location}</span>` : '';
  const company = user.company ? `<span>Company: ${user.company}</span>` : '';
  const followers = `<span>Followers: ${user.followers}</span>`;
  const following = `<span>Following: ${user.following}</span>`;
  const publicRepos = `<span>Public repos: ${user.public_repos}</span>`;

  $('#user-profile').html(`
    <div class="profile-card">
      <img src="${user.avatar_url}" alt="${user.login}" />
      <h3>${name}</h3>
      <p><a href="${user.html_url}" target="_blank" rel="noopener noreferrer">@${user.login}</a></p>
      ${bio}
      <div class="profile-meta">
        ${location}
        ${company}
        ${followers}
        ${following}
        ${publicRepos}
      </div>
    </div>
  `);
};

const renderRepositories = (repositories) => {
  const $list = $('#repositories');
  $list.empty();

  if (!repositories.length) {
    $list.append('<li class="repo-item"><p>No public repositories found.</p></li>');
    return;
  }

  repositories.forEach((repo) => {
    const description = repo.description || 'No description';
    const language = repo.language || 'Unknown';
    const stars = repo.stargazers_count;

    $list.append(`
      <li class="repo-item">
        <a href="${repo.html_url}" target="_blank" rel="noopener noreferrer">${repo.name}</a>
        <p>${description}</p>
        <div class="repo-meta">Language: ${language} | Stars: ${stars}</div>
      </li>
    `);
  });
};

const fetchRepositories = (username) => {
  const url = `${baseApiUrl}/users/${encodeURIComponent(username)}/repos${buildAuthQuery()}`;

  $.ajax({
    url,
    method: 'GET',
    dataType: 'json',
    success: (repositories) => {
      setStatus('');
      renderRepositories(repositories);
    },
    error: () => {
      setStatus('Failed to load repositories.');
    }
  });
};

const fetchUser = (username) => {
  const url = `${baseApiUrl}/users/${encodeURIComponent(username)}${buildAuthQuery()}`;

  showLoader();
  setStatus('');

  $.ajax({
    url,
    method: 'GET',
    dataType: 'json',
    success: (user) => {
      renderUser(user);
      fetchRepositories(user.login);
    },
    error: (xhr) => {
      $('#user-profile').empty();
      $('#repositories').empty();
      if (xhr.status === 404) {
        setStatus('User not found.');
      } else {
        setStatus('Error while fetching user data.');
      }
    }
  });
};

const init = () => {
  $('#search-form').on('submit', (event) => {
    event.preventDefault();
    const username = $('input[name="username"]', event.currentTarget).val().trim();

    if (!username) {
      setStatus('Please enter a GitHub username.');
      return;
    }

    fetchUser(username);
  });
};

$(document).ready(() => {
  init();
});