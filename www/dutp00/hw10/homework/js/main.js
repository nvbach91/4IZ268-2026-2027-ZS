/**
 * Git The Hub
 */

// INSERT CLIENT ID FROM GITHUB
const CLIENT_ID = 'Ov23ctqFkDH7wZb2iNsu';
// INSERT CLIENT SECRET FROM GITHUB
const CLIENT_SECRET = 'ce04e79da1186cf747c09f3e61c212b9794d532c';

const App = {
  baseApiUrl: 'https://api.github.com',

  request(endpoint) {
    const query = `client_id=${encodeURIComponent(CLIENT_ID)}&client_secret=${encodeURIComponent(CLIENT_SECRET)}`;
    return $.ajax({
      url: `${this.baseApiUrl}${endpoint}?${query}`,
      method: 'GET',
      dataType: 'json',
    });
  },

  fetchUser(username) {
    return this.request(`/users/${encodeURIComponent(username)}`);
  },

  fetchRepositories(username) {
    return this.request(`/users/${encodeURIComponent(username)}/repos`);
  },

  renderUser(user) {
    const $card = $('<div>', { class: 'user-card' });
    const $avatar = $('<img>', {
      class: 'user-avatar',
      src: user.avatar_url,
      alt: `${user.login} avatar`,
    });

    const $info = $('<div>', { class: 'user-info' });
    const displayName = user.name ? `${user.name} (${user.login})` : user.login;
    $info.append($('<h3>').text(displayName));

    if (user.bio) {
      $info.append($('<p>').text(user.bio));
    }
    if (user.location) {
      $info.append($('<p>').text(`Location: ${user.location}`));
    }
    if (user.company) {
      $info.append($('<p>').text(`Company: ${user.company}`));
    }

    $info.append(
      $('<p>').text(
        `Public repos: ${user.public_repos} | Followers: ${user.followers} | Following: ${user.following}`
      )
    );

    const $profileLink = $('<a>', {
      href: user.html_url,
      target: '_blank',
      rel: 'noopener noreferrer',
    }).text('View on GitHub');
    $info.append($('<p>').append($profileLink));

    $card.append($avatar, $info);
    this.$userProfile.empty().append($card);
  },

  renderRepositories(repositories) {
    this.$repositories.empty();

    if (!repositories.length) {
      this.$repositories.append($('<li>', { class: 'repo-item' }).text('No public repositories found.'));
      return;
    }

    const $items = repositories.map((repo) => {
      const $li = $('<li>', { class: 'repo-item' });
      const $link = $('<a>', {
        href: repo.html_url,
        target: '_blank',
        rel: 'noopener noreferrer',
      }).text(repo.name);
      $li.append($link);

      if (repo.description) {
        $li.append($('<p>', { class: 'repo-description' }).text(repo.description));
      }

      return $li;
    });

    this.$repositories.append($items);
  },

  renderMessage(message, isError = false) {
    const $p = $('<p>', { class: isError ? 'error-message' : '' }).text(message);
    this.$userProfile.empty().append($p);
  },

  async handleSearch(username) {
    this.$repositories.empty();
    this.$userProfile.html('<div class="loader"></div>');

    let user;
    try {
      user = await this.fetchUser(username);
      this.renderUser(user);
    } catch (err) {
      const message =
        err && err.status === 404
          ? `User "${username}" not found.`
          : err && err.status === 403
            ? 'GitHub API rate limit exceeded. Please try again later.'
            : 'Failed to load user data.';
      this.renderMessage(message, true);
      return;
    }

    try {
      const repositories = await this.fetchRepositories(user.login);
      this.renderRepositories(repositories);
    } catch (err) {
      this.$repositories.html('<li class="repo-item error-message">Failed to load repositories.</li>');
    }
  },

  init() {
    this.$form = $('#search-form');
    this.$input = this.$form.find('input[name="username"]');
    this.$userProfile = $('#user-profile');
    this.$repositories = $('#repositories');

    this.$form.on('submit', (e) => {
      e.preventDefault();
      const username = this.$input.val().trim();
      if (!username) {
        this.$repositories.empty();
        this.renderMessage('Please enter a GitHub username.', true);
        return;
      }
      this.handleSearch(username);
    });
  },
};

$(document).ready(() => {
  App.init();
});
