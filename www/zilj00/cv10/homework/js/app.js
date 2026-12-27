// Příklad volání na GitHub API
const CLIENT_ID = 'Iv23liSncgCix4TQc7Af';     // client_id získáte po registraci OAuth účtu
const CLIENT_SECRET = '2c9304f1b2e2763facbeb452bceed94a52a8113d'; // client_secret získáte po registraci OAuth účtu
const BASE_API_URL = 'https://api.github.com';

const searchForm = $('#search-form');
const usernameInput = $('input[name="username"]');
const userProfileContainer = $('#user-profile');
const repositoriesContainer = $('#repositories');

const fetchUser = async (username) => {
    const url = `${BASE_API_URL}/users/${username}`;
    return await $.ajax({
        url: url,
        method: 'GET',
        dataType: 'json'
    });
};
const fetchRepositories = async (userLogin) => {
    const url = `${BASE_API_URL}/users/${userLogin}/repos`;
    return await $.ajax({
        url: url,
        method: 'GET',
        dataType: 'json'
    });
};

const displayUser = (user) => {
    const userHtml = `
        <div class="user-card">
            <div class="user-left">
                <img src="${user.avatar_url}" alt="${user.login}" />
                <h2>${user.name || user.login}</h2>
                <span class="user-login">@${user.login}</span>
            </div>
            <div class="user-right">
                <p class="user-bio">${user.bio || 'No bio available'}</p>
                <div class="user-stats">
                    <div class="stat-pill">
                        <span class="stat-value">${user.followers}</span>
                        <span class="stat-label">Followers</span>
                    </div>
                    <div class="stat-pill">
                        <span class="stat-value">${user.following}</span>
                        <span class="stat-label">Following</span>
                    </div>
                    <div class="stat-pill">
                        <span class="stat-value">${user.public_repos}</span>
                        <span class="stat-label">Repos</span>
                    </div>
                </div>
                <p class="user-meta"><strong>Location:</strong> ${user.location || 'Unknown'}</p>
                <a class="profile-btn" href="${user.html_url}" target="_blank">View GitHub Profile</a>
            </div>
        </div>
        <hr />
    `;
    userProfileContainer.empty().append(userHtml);
};

const displayRepositories = (repositories) => {
    repositoriesContainer.empty();

    if (repositories.length === 0) {
        repositoriesContainer.append('<li class="repo-empty">This user has no public repositories.</li>');
        return;
    }

    const reposHtml = repositories.map((repo) => `
        <li class="repo-card">
            <a class="repo-title" href="${repo.html_url}" target="_blank">${repo.name}</a>
            <p class="repo-desc">${repo.description || 'No description provided.'}</p>
            <div class="repo-footer">
                ${repo.language ? `<span class="repo-badge">${repo.language}</span>` : ''}
                <span class="repo-badge">★ ${repo.stargazers_count}</span>
            </div>
        </li>
    `).join('');

    repositoriesContainer.append(reposHtml);
};

searchForm.on('submit', async (e) => {
    e.preventDefault(); // Zabrání reloadu stránky

    const username = usernameInput.val().trim();
    if (!username) return;

    // Zobrazení loaderu z main.css
    userProfileContainer.empty().append('<div class="loader"></div>');
    repositoriesContainer.empty();

    try {
        const user = await fetchUser(username);
        displayUser(user);

        const repositories = await fetchRepositories(user.login);
        displayRepositories(repositories);
    } catch (err) {
        console.error(err);
        userProfileContainer.empty().append('<p style="color: red;">User not found</p>');
        repositoriesContainer.empty();
    }
});