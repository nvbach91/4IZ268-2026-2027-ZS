const BASE_API_URL = 'https://api.github.com';

const form = $('#search-form');
const usernameInput = $('#username');
const userProfileContainer = $('#user-profile');
const repositoriesContainer = $('#repositories');

const fetchUser = (username) => {
    const url = `${BASE_API_URL}/users/${encodeURIComponent(username)}`;
    return $.ajax({ url, method: 'GET', dataType: 'json' });
};

const fetchRepositories = (userLogin) => {
    const url = `${BASE_API_URL}/users/${encodeURIComponent(userLogin)}/repos?per_page=100`;
    return $.ajax({ url, method: 'GET', dataType: 'json' });
};

const formatDate = (isoString) => {
    const d = new Date(isoString);
    return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`;
};

const createRow = (label, value) => {
    const row = $('<div class="row"></div>');
    row.append($('<span></span>').text(label));
    row.append($('<b></b>').text(value || '-'));
    return row;
};

const displayUser = (user) => {
    userProfileContainer.empty();
    userProfileContainer.append($('<h2></h2>').text(user.name || user.login));

    const profile = $('<div class="profile"></div>');

    const left = $('<div class="profile-left"></div>');
    left.append($('<img>').attr({ src: user.avatar_url, alt: user.login }));
    left.append($('<a class="button"></a>').attr({ href: user.html_url, target: '_blank' }).text('View profile'));

    const right = $('<div class="profile-right"></div>');
    right.append(createRow('Login', user.login));
    right.append(createRow('Bio', user.bio));
    right.append(createRow('Location', user.location));
    right.append(createRow('Company', user.company));
    right.append(createRow('Email', user.email));
    right.append(createRow('Followers', user.followers));
    right.append(createRow('Registered', formatDate(user.created_at)));

    const linkRow = $('<div class="row"></div>');
    linkRow.append($('<a></a>').attr({ href: user.html_url, target: '_blank' }).text(user.html_url));
    right.append(linkRow);

    profile.append(left, right);
    userProfileContainer.append(profile);
};

const displayRepositories = (repositories) => {
    repositoriesContainer.empty();
    repositoriesContainer.append($('<h2></h2>').text('Repositories'));

    if (repositories.length === 0) {
        repositoriesContainer.append($('<p class="count"></p>').text('This user has no public repositories'));
        return;
    }

    repositoriesContainer.append($('<p class="count"></p>').text(`This user has ${repositories.length} repositories`));

    repositories.forEach((repo) => {
        const row = $('<div class="repo"></div>');
        row.append($('<span></span>').text(repo.name));
        row.append($('<a></a>').attr({ href: repo.html_url, target: '_blank' }).text(repo.html_url));
        repositoriesContainer.append(row);
    });
};

const showMessage = (text) => {
    userProfileContainer.empty().append($('<p class="message"></p>').text(text));
    repositoriesContainer.empty();
};

const search = async (username) => {
    userProfileContainer.empty().append($('<p class="message"></p>').text('Loading...'));
    repositoriesContainer.empty();
    try {
        const user = await fetchUser(username);
        displayUser(user);
        const repositories = await fetchRepositories(user.login);
        displayRepositories(repositories);
    } catch (err) {
        console.error(err);
        if (err.status === 404) {
            showMessage('User not found');
        } else if (err.status === 403) {
            showMessage('GitHub API rate limit exceeded, try again later');
        } else {
            showMessage('Something went wrong, try again');
        }
    }
};

form.on('submit', (e) => {
    e.preventDefault();
    const username = usernameInput.val().trim();
    if (!username) {
        showMessage('Enter a username');
        return;
    }
    search(username);
});