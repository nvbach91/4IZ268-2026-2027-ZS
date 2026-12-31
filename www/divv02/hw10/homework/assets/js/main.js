const BASE_API_URL = 'https://api.github.com';
const userProfileContainer = $('#user-profile');
const userReposContainer = $('#user-repos');

const fetchUser = async (username) => {
    const url = `${BASE_API_URL}/users/${encodeURIComponent(username)}`;
    const data = await $.ajax({ url, method: 'GET' });
    return { data };
};

const fetchRepositories = async (userLogin) => {
    const url = `${BASE_API_URL}/users/${encodeURIComponent(userLogin)}/repos`;
    const data = await $.ajax({ url, method: 'GET' });
    return { data };
};

const displayUser = (user) => {
    userProfileContainer.empty().append(`
        <img src="${user.avatar_url}" alt="${user.login}" width="100">
        <h2>${user.name || user.login}</h2>
        <p>${user.bio || ''}</p>
        <p>Repos: ${user.public_repos} | Followers: ${user.followers}</p>
    `);
};

const displayRepositories = (repositories) => {
    const list = $('<ul></ul>');
    repositories.forEach((repo) => {
        list.append(`<li><a href="${repo.html_url}" target="_blank">${repo.name}</a></li>`);
    });
    userReposContainer.empty().append(list);
};

$('#search-form').on('submit', async (event) => {
    event.preventDefault();
    const username = $('#username-input').val().trim();
    if (!username) return;

    try {
        const userResp = await fetchUser(username);
        displayUser(userResp.data);
        const repositoriesResp = await fetchRepositories(userResp.data.login);
        displayRepositories(repositoriesResp.data);
    } catch (err) {
        console.error(err);
    }
});