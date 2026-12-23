const CLIENT_ID = 'Ov23li4VQM6lHLxnRdj2';
const CLIENT_SECRET = '1476a11b6088f9b9c16261e44d35b1d50b0898e9';
const BASE_API_URL = 'https://api.github.com';

const userProfileContainer = $('#user-profile');
const repositoriesContainer = $('#repositories-section');
const searchForm = $('#search-form');
const usernameInput = $('#username-input');

// 1. Funkce pro staĹľenĂ­ informacĂ­ o uĹľivateli pomocĂ­ jQuery AJAX
const fetchUser = async (username) => {
    const url = `${BASE_API_URL}/users/${username}?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}`;
    return await $.ajax({
        url: url,
        method: 'GET'
    });
};

// 2. Funkce pro staĹľenĂ­ seznamu repozitĂˇĹ™ĹŻ uĹľivatele
const fetchRepositories = async (userLogin) => {
    const url = `${BASE_API_URL}/users/${userLogin}/repos?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}`;
    return await $.ajax({
        url: url,
        method: 'GET'
    });
};

// PomocnĂˇ funkce pro formĂˇtovĂˇnĂ­ data do podoby "16. 9. 2014"
const formatDate = (isoDateString) => {
    const date = new Date(isoDateString);
    return `${date.getDate()}. ${date.getMonth() + 1}. ${date.getFullYear()}`;
};

// 3. Funkce pro vykreslenĂ­ profilu uĹľivatele do HTML
const displayUser = (user) => {
    const name = user.name || user.login;
    const bio = user.bio || '-';
    const location = user.location || '-';
    const company = user.company || '-';
    const email = user.email || '-';
    const registeredDate = formatDate(user.created_at);

    const userHtml = `
        <div class="profile-header">${name}</div>
        <div class="profile-grid">
            <div class="profile-left">
                <img src="${user.avatar_url}" alt="${user.login}">
                <a href="${user.html_url}" target="_blank" class="btn-red">View profile</a>
            </div>
            <div class="profile-right">
                <div class="info-row">
                    <span class="info-label">Login</span>
                    <span class="info-value">${user.login}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Bio</span>
                    <span class="info-value">${bio}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Location</span>
                    <span class="info-value">${location}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Description</span>
                    <span class="info-value">${company}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Email</span>
                    <span class="info-value">${email}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Followers</span>
                    <span class="info-value">${user.followers}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Registered</span>
                    <span class="info-value">${registeredDate}</span>
                </div>
                <div class="info-row">
                    <a href="${user.html_url}" target="_blank">${user.html_url}</a>
                </div>
            </div>
        </div>
    `;

    userProfileContainer.empty().append(userHtml);
};

// 4. Funkce pro vykreslenĂ­ repozitĂˇĹ™ĹŻ do HTML
const displayRepositories = (repositories) => {
    let reposListHtml = '';

    repositories.forEach((repo) => {
        reposListHtml += `
            <div class="repo-row">
                <div class="repo-name">${repo.name}</div>
                <div class="repo-url">
                    <a href="${repo.url}" target="_blank">${repo.url}</a>
                </div>
            </div>
        `;
    });

    const sectionHtml = `
        <div class="repos-header">
            <h2>Repositories</h2>
            <p class="repos-count">This user has ${repositories.length} repositories</p>
        </div>
        <div class="repo-list">
            ${reposListHtml}
        </div>
    `;

    repositoriesContainer.empty().append(sectionHtml);
};

// 5. Obsluha odeslĂˇnĂ­ formulĂˇĹ™e
searchForm.on('submit', async (e) => {
    e.preventDefault();

    const username = usernameInput.val().trim();
    if (!username) return;

    userProfileContainer.empty();
    repositoriesContainer.empty();

    try {
        const user = await fetchUser(username);
        displayUser(user);

        const repositories = await fetchRepositories(user.login);
        displayRepositories(repositories);
    } catch (err) {
        console.error(err);
        userProfileContainer.empty().append('<p class="error-msg">User not found</p>');
    }
});