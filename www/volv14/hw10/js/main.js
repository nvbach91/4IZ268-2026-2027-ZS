/**
 * Git The Hub
 */
const App = {
  baseApiUrl: 'https://api.github.com',

  init() {
    this.$form = $('#search-form');
    this.$input = this.$form.find('input[name="username"]');
    this.$userProfile = $('#user-profile');
    this.$repositories = $('#repositories');

    this.$form.on('submit', (e) => {
      e.preventDefault();
      const username = this.$input.val().trim();
      if (!username) return;
      this.searchUser(username);
    });
  },

  showLoader() {
    this.$userProfile.html('<div class="loader"></div>');
    this.$repositories.empty();
  },

  async searchUser(username) {
    this.showLoader();

    try {
      const user = await this.fetchUser(username);
      this.renderUser(user);

      const repos = await this.fetchRepositories(user.login);
      this.renderRepositories(repos);
    } catch (err) {
      this.$userProfile.html('<p class="error">User not found</p>');
      this.$repositories.empty();
    }
  },

  fetchUser(username) {
    return $.ajax({
      url: `${this.baseApiUrl}/users/${encodeURIComponent(username)}`,
      method: 'GET',
      dataType: 'json'
    });
  },

  fetchRepositories(username) {
    return $.ajax({
      url: `${this.baseApiUrl}/users/${encodeURIComponent(username)}/repos`,
      method: 'GET',
      dataType: 'json',
      data: {
        sort: 'updated',
        per_page: 30
      }
    });
  },

  renderUser(user) {
    const bio = user.bio ? `<p>${user.bio}</p>` : '';
    const location = user.location ? `<li><strong>Location:</strong> ${user.location}</li>` : '';
    const company = user.company ? `<li><strong>Company:</strong> ${user.company}</li>` : '';

    const html = `
      <div class="profile-card">
        <img src="${user.avatar_url}" alt="${user.login}" width="120" />
        <div class="profile-info">
          <h3>${user.name || user.login}</h3>
          <p><a href="${user.html_url}" target="_blank">@${user.login}</a></p>
          ${bio}
          <ul>
            ${location}
            ${company}
            <li><strong>Public repos:</strong> ${user.public_repos}</li>
            <li><strong>Followers:</strong> ${user.followers} | <strong>Following:</strong> ${user.following}</li>
          </ul>
        </div>
      </div>
    `;

    this.$userProfile.html(html);
  },

  renderRepositories(repositories) {
    if (!repositories || repositories.length === 0) {
      this.$repositories.html('<li>No public repositories found.</li>');
      return;
    }

    const itemsHtml = repositories.map((repo) => {
      const description = repo.description ? `<p>${repo.description}</p>` : '';
      const language = repo.language ? `<span>${repo.language}</span>` : '';
      return `
        <li class="repo-item">
          <a href="${repo.html_url}" target="_blank"><strong>${repo.name}</strong></a>
          ${language}
          ${description}
        </li>
      `;
    }).join('');

    this.$repositories.html(itemsHtml);
  }
};

$(document).ready(() => {
  App.init();
});