const baseApiUrl = 'https://api.github.com';

const searchForm = $('#search-form');
const userProfile = $('#user-profile');
const repositoriesList = $('#repositories');

const fetchUser = (username) => {
  return $.getJSON(`${baseApiUrl}/users/${username}`);
};

const fetchRepositories = (username) => {
  return $.getJSON(`${baseApiUrl}/users/${username}/repos`);
};

const renderUser = (user) => {
  const created = new Date(user.created_at).toLocaleDateString('cs-CZ');
  userProfile.empty().append(`
    <img src="${user.avatar_url}" alt="${user.login}">
    <div class="info">
      <p><strong>Login:</strong> ${user.login}</p>
      <p><strong>Name:</strong> ${user.name || '-'}</p>
      <p><strong>Bio:</strong> ${user.bio || '-'}</p>
      <p><strong>Location:</strong> ${user.location || '-'}</p>
      <p><strong>Company:</strong> ${user.company || '-'}</p>
      <p><strong>Email:</strong> ${user.email || '-'}</p>
      <p><strong>Followers:</strong> ${user.followers}</p>
      <p><strong>Registered:</strong> ${created}</p>
      <p><a class="btn" href="${user.html_url}" target="_blank">View profile</a></p>
    </div>
  `);
};

const renderRepositories = (repositories) => {
  repositoriesList.empty();
  if (!repositories.length) {
    repositoriesList.append('<li>This user has no repositories</li>');
    return;
  }
  repositories.forEach((repo) => {
    repositoriesList.append(`
      <li>
        <span>${repo.name}</span>
        <a href="${repo.html_url}" target="_blank">${repo.html_url}</a>
      </li>
    `);
  });
};

const init = () => {
  searchForm.on('submit', async (e) => {
    e.preventDefault();
    const username = searchForm.find('input[name="username"]').val().trim();
    if (!username) {
      return;
    }
    repositoriesList.empty();
    userProfile.empty().append('<div class="loader"></div>');
    try {
      const user = await fetchUser(username);
      renderUser(user);
      repositoriesList.append('<div class="loader"></div>');
      const repositories = await fetchRepositories(user.login);
      renderRepositories(repositories);
    } catch (err) {
      console.error(err);
      repositoriesList.empty();
      userProfile.empty().append('<p>User not found</p>');
    }
  });
};

$(document).ready(() => {
  init();
});
