/**
 * Git The Hub
 * Encapsulated in a single namespace object to avoid polluting the global scope.
 */
const GitTheHub = {
  baseApiUrl: 'https://api.github.com',
  // Optional: set a read-only personal access token locally to raise rate limits.
  // Never commit real tokens or secrets to a public repository.
  apiToken: '',
  reposPerPage: 100,
  currentRequestId: 0,
  $elements: {},

  init() {
    this.$elements = {
      form: $('#search-form'),
      input: $('#username-input'),
      button: $('#search-button'),
      status: $('#status-message'),
      profile: $('#user-profile'),
      reposSection: $('#repositories-section'),
      reposLoader: $('#repositories-loader'),
      repoCount: $('#repo-count'),
      repoList: $('#repositories'),
    };

    this.$elements.form.on('submit', (event) => {
      event.preventDefault();
      this.handleSearch();
    });
  },

  buildHeaders() {
    const headers = {};
    if (this.apiToken.trim() !== '') {
      headers.Authorization = `Bearer ${this.apiToken.trim()}`;
    }
    return headers;
  },

  resetView() {
    this.$elements.status.empty();
    this.$elements.profile.empty();
    this.$elements.reposLoader.empty();
    this.$elements.repoList.empty();
    this.$elements.repoCount.text('');
    this.$elements.reposSection.addClass('is-hidden');
  },

  showNotice(message, type) {
    const cssClass = type === 'error' ? 'notice notice-error' : 'notice notice-info';
    const $notice = $('<div>', { class: cssClass, text: message });
    this.$elements.status.empty().append($notice);
  },

  showLoader($target) {
    $target.empty().append($('<div>', { class: 'loader', 'aria-label': 'Loading' }));
  },

  formatDate(isoString) {
    if (!isoString) {
      return 'Not specified';
    }
    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) {
      return 'Not specified';
    }
    return parsed.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  },

  normalizeExternalUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') {
      return null;
    }
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      return null;
    }
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const url = new URL(candidate);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        return url.href;
      }
    } catch (_err) {
      return null;
    }
    return null;
  },

  getErrorMessage(jqXHR, fallbackMessage) {
    if (jqXHR.status === 404) {
      return 'User not found on GitHub. Please check the username and try again.';
    }
    if (jqXHR.status === 403) {
      return 'GitHub API rate limit exceeded. Please wait a while and try again.';
    }
    return fallbackMessage;
  },

  handleSearch() {
    const username = this.$elements.input.val().trim();
    this.resetView();

    if (!username) {
      this.showNotice('Please enter a GitHub username.', 'info');
      this.$elements.input.focus();
      return;
    }

    const requestId = ++this.currentRequestId;
    this.$elements.button.prop('disabled', true);
    this.showLoader(this.$elements.profile);

    this.fetchUser(username)
      .done((user) => {
        if (requestId !== this.currentRequestId) {
          return;
        }
        this.renderUser(user);
        this.fetchRepositories(user.login, user.public_repos, requestId);
      })
      .fail((jqXHR) => {
        if (requestId !== this.currentRequestId) {
          return;
        }
        this.$elements.profile.empty();
        const message = this.getErrorMessage(
          jqXHR,
          'Could not load user data. Please check your connection and try again.'
        );
        this.showNotice(message, 'error');
        this.$elements.button.prop('disabled', false);
      });
  },

  fetchUser(username) {
    const safeUsername = encodeURIComponent(username);
    return $.ajax({
      url: `${this.baseApiUrl}/users/${safeUsername}`,
      method: 'GET',
      dataType: 'json',
      headers: this.buildHeaders(),
    });
  },

  renderUser(user) {
    const $card = $('<article>', { class: 'profile-card' });

    const $avatar = $('<img>', {
      class: 'profile-avatar',
      src: user.avatar_url,
      alt: `${user.login} avatar`,
    });

    const $details = $('<div>', { class: 'profile-details' });

    const $header = $('<div>', { class: 'profile-header' }).append(
      $('<h2>', { class: 'profile-name', text: user.name || user.login }),
      $('<a>', {
        class: 'profile-login',
        href: user.html_url,
        target: '_blank',
        rel: 'noopener noreferrer',
        text: `@${user.login}`,
      })
    );

    const $bio = $('<p>', {
      class: 'profile-bio',
      text: user.bio || 'No bio provided.',
    });

    const $stats = $('<ul>', { class: 'profile-stats' }).append(
      this.createStatItem(user.public_repos, 'Public repos'),
      this.createStatItem(user.followers, 'Followers'),
      this.createStatItem(user.following, 'Following'),
      this.createStatItem(user.public_gists, 'Gists')
    );

    const $meta = $('<ul>', { class: 'profile-meta' }).append(
      this.createMetaItem('Location:', user.location || 'Not specified'),
      this.createMetaItem('Company:', user.company || 'Not specified'),
      this.createMetaItem('Joined:', this.formatDate(user.created_at))
    );

    const blogUrl = this.normalizeExternalUrl(user.blog);
    if (blogUrl) {
      const $blogLi = $('<li>').append(
        $('<span>', { class: 'meta-label', text: 'Website:' }),
        $('<a>', {
          href: blogUrl,
          target: '_blank',
          rel: 'noopener noreferrer',
          text: user.blog.trim(),
        })
      );
      $meta.append($blogLi);
    }

    const $profileLink = $('<a>', {
      class: 'profile-link',
      href: user.html_url,
      target: '_blank',
      rel: 'noopener noreferrer',
      text: 'View profile on GitHub',
    });

    $details.append($header, $bio, $stats, $meta, $profileLink);
    $card.append($avatar, $details);

    this.$elements.profile.empty().append($card);
  },

  createStatItem(value, label) {
    return $('<li>', { class: 'stat-item' }).append(
      $('<strong>', { text: value ?? 0 }),
      document.createTextNode(` ${label}`)
    );
  },

  createMetaItem(label, value) {
    return $('<li>').append(
      $('<span>', { class: 'meta-label', text: label }),
      $('<span>', { text: value })
    );
  },

  fetchRepositories(username, totalPublicRepos, requestId) {
    this.$elements.reposSection.removeClass('is-hidden');
    this.$elements.repoList.empty();
    this.showLoader(this.$elements.reposLoader);

    const safeUsername = encodeURIComponent(username);
    $.ajax({
      url: `${this.baseApiUrl}/users/${safeUsername}/repos`,
      method: 'GET',
      dataType: 'json',
      data: {
        sort: 'updated',
        per_page: this.reposPerPage,
      },
      headers: this.buildHeaders(),
    })
      .done((repos) => {
        if (requestId !== this.currentRequestId) {
          return;
        }
        this.renderRepositories(repos, totalPublicRepos);
      })
      .fail((jqXHR) => {
        if (requestId !== this.currentRequestId) {
          return;
        }
        const message = this.getErrorMessage(
          jqXHR,
          'Could not load repositories for this user.'
        );
        this.$elements.repoList.empty().append(
          $('<li>', { class: 'notice notice-error', text: message })
        );
      })
      .always(() => {
        if (requestId !== this.currentRequestId) {
          return;
        }
        this.$elements.reposLoader.empty();
        this.$elements.button.prop('disabled', false);
      });
  },

  renderRepositories(repositories, totalPublicRepos) {
    const $list = this.$elements.repoList.empty();

    if (!Array.isArray(repositories) || repositories.length === 0) {
      this.$elements.repoCount.text('0 repositories');
      $list.append(
        $('<li>', {
          class: 'notice notice-info',
          text: 'This user has no public repositories yet.',
        })
      );
      return;
    }

    const total = typeof totalPublicRepos === 'number' ? totalPublicRepos : repositories.length;
    if (total > repositories.length) {
      this.$elements.repoCount.text(`Showing ${repositories.length} of ${total} repositories`);
    } else {
      const noun = repositories.length === 1 ? 'repository' : 'repositories';
      this.$elements.repoCount.text(`${repositories.length} ${noun}`);
    }

    const items = repositories.map((repo) => {
      const $item = $('<li>', { class: 'repo-card' });

      const $top = $('<div>').append(
        $('<h3>', { class: 'repo-title' }).append(
          $('<a>', {
            href: repo.html_url,
            target: '_blank',
            rel: 'noopener noreferrer',
            text: repo.name,
          })
        ),
        $('<p>', {
          class: 'repo-description',
          text: repo.description || 'No description provided.',
        })
      );

      const $footer = $('<div>', { class: 'repo-footer' });
      if (repo.language) {
        $footer.append($('<span>', { class: 'repo-lang', text: repo.language }));
      }
      $footer.append(
        $('<span>', { text: `Stars: ${repo.stargazers_count ?? 0}` }),
        $('<span>', { text: `Forks: ${repo.forks_count ?? 0}` }),
        $('<span>', { text: `Updated: ${this.formatDate(repo.updated_at)}` })
      );

      $item.append($top, $footer);
      return $item;
    });

    $list.append(items);
  },
};

$(document).ready(() => {
  GitTheHub.init();
});
