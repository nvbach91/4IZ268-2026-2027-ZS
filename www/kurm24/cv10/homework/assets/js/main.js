// Příklad volání na GitHub API
const CLIENT_ID = 'Iv23li0jU28WVt5WiwME';     // client_id získáte po registraci OAuth účtu
const CLIENT_SECRET = '8c621e0dfbfff2281596fce7016b00573213bc13'; // client_secret získáte po registraci OAuth účtu
const BASE_API_URL = 'https://api.github.com';

const userProfileContainer = $('#user-profile')

const fetchUser = async (username) => {
    // sestavujeme URL, který obsahuje parametry CLIENT_ID a CLIENT_SECRET
    // každý parametr se určuje v podobě klíč=hodnota, parametry se oddělují ampersandem,
    // na začátek přidáme otazník
    // např. ?client_id=abcdef&client_secret=fedcba
    const url = `${BASE_API_URL}/users/${username}?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}`;
    return { data: await $.getJSON(url) };
};
const fetchRepositories = async (userLogin) => {
    const url = `${BASE_API_URL}/users/${userLogin}/repos?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}`;
    return { data: await $.getJSON(url) };
};
const displayUser = (user) => {
    const profile = document.querySelector('#user-profile');
    // kostru vytváříme znovu, protože loader obsah kontejneru přepisuje
    profile.innerHTML = `
        <img class="avatar" width="150">
        <h2 class="name"></h2>
        <p>Login: <span class="login"></span></p>
        <p>Bio: <span class="bio"></span></p>
        <p>Location: <span class="location"></span></p>
        <p>Email: <span class="email"></span></p>
        <p>Followers: <span class="followers"></span></p>
        <p>Registered: <span class="registered"></span></p>
        <a class="profile-link" target="_blank">View profile</a>
    `;
    profile.querySelector('.avatar').src = user.avatar_url;
    profile.querySelector('.avatar').alt = user.login;
    profile.querySelector('.name').textContent = user.name || user.login;
    profile.querySelector('.login').textContent = user.login;
    profile.querySelector('.bio').textContent = user.bio || '-';
    profile.querySelector('.location').textContent = user.location || '-';
    profile.querySelector('.email').textContent = user.email || '-';
    profile.querySelector('.followers').textContent = user.followers;
    profile.querySelector('.registered').textContent = new Date(user.created_at).toLocaleDateString();
    profile.querySelector('.profile-link').href = user.html_url;
};
const displayRepositories = (repositories) => {
    const list = $('#repositories').empty();
    repositories.forEach((repo) => {
        list.append(`<li><a href="${repo.html_url}" target="_blank">${repo.name}</a></li>`);
    });
};
(async () => {
    userProfileContainer.html('<div class="loader"></div>');
    try {
        const userResp = await fetchUser('some_username');
        displayUser(userResp.data);
        const repositoriesResp = await fetchRepositories(userResp.data.login);
        displayRepositories(repositoriesResp.data);
  } catch (err) {
        console.error(err);
        userProfileContainer.empty().append('<p>User not found</p>');
  }
})();

// vyhledání uživatele
$('#search-form').on('submit', async (e) => {
    e.preventDefault();
    $('#repositories').empty();
    userProfileContainer.html('<div class="loader"></div>');
    try {
        const userResp = await fetchUser($('[name="username"]').val());
        displayUser(userResp.data);
        const repositoriesResp = await fetchRepositories(userResp.data.login);
        displayRepositories(repositoriesResp.data);
    } catch (err) {
        console.error(err);
        userProfileContainer.empty().append('<p>User not found</p>');
    }
});
