const CLIENT_ID = 'Ov23lisYQ4LO7uW8EPvm';     // client_id získáte po registraci OAuth účtu
const CLIENT_SECRET = 'b122f875ff76f5995fb90dad909ff71282bbe689'; // client_secret získáte po registraci OAuth účtu
const BASE_API_URL = 'https://api.github.com';
const userProfileContainer = document.querySelector('#user-profile');
const input = document.querySelector('#form');
const form_element = document.querySelector('form');

const avatar = document.querySelector('.avatar');
const login = document.querySelector('.login');
const git_name = document.querySelector('.name');
const repos_url = document.querySelector('.repos_url');
const followers = document.querySelector('.followers');
const registered = document.querySelector('.registered');
const html_url = document.querySelector('.html_url');

const reposText = document.querySelector('.repos');

const showNotFound = () => {
    login.innerHTML = "User not found";
    git_name.innerHTML = "";
    repos_url.innerHTML = "";
    repos_url.removeAttribute("href");
    followers.innerHTML = "";
    registered.innerHTML = "";
    html_url.innerHTML = "";
    html_url.removeAttribute("href");
    avatar.setAttribute("style", "display: none");
};

form_element.addEventListener('submit', (e) => {
    reposText.innerHTML = "";
    avatar.innerHTML = "";
    login.innerHTML = "";
    git_name.innerHTML = "";
    repos_url.innerHTML = "";
    followers.innerHTML = "";
    registered.innerHTML = "";
    html_url.innerHTML = "";
    //userProfileContainer.innerHTML = "";

    e.preventDefault();
    (async () => {
        try {
            const userResp = await fetchUser(`${input.value}`);
            displayUser(userResp);
            const repositoriesResp = await fetchRepositories(userResp.login);
            displayRepositories(repositoriesResp);
        } catch (err) {
            // console.error(err);
            showNotFound();
            avatar.setAttribute("style", "display: none");
        }

    })();
})
const fetchUser = async (username) => {
    const url = `${BASE_API_URL}/users/${username}?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}`;
    const fetchUrl = await fetch(url);
    const response = await fetchUrl.json();
    return response;

};
const fetchRepositories = async (userLogin) => {
    const url = `${BASE_API_URL}/users/${userLogin}/repos?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}`;
    const fetchUrl = await fetch(url);
    const repoResponse = await fetchUrl.json();
    return repoResponse;
};
const displayUser = (user) => {
    avatar.removeAttribute("style")
    avatar.src = user.avatar_url;
    avatar.alt = user.login;
    login.innerHTML = "<b>login: </b>" + user.login
    git_name.innerHTML = "<b>Git name: </b>" + user.name
    repos_url.href = user.repos_url;
    repos_url.innerHTML = "<b>html url:</b> " + user.repos_url;
    followers.innerHTML = "<b>followers: </b>" + user.followers
    const registration = (user.created_at).slice(0, 10)
    registered.innerHTML = "<b>registered: </b> " + registration
    html_url.href = user.html_url;
    html_url.innerHTML = "<b>html url:</b> " + user.html_url;
};
const displayRepositories = (repositories) => {
    const repos = Object.keys(repositories);
    const repo_count = repos.length;
    for (let i = 0; i < repo_count; i += 1) {
        const name = document.createElement('div');
        name.innerHTML = "<b>name: </b>" + repositories[i].name;
        const url = document.createElement('a');
        url.href = repositories[i].html_url;
        url.innerHTML = "<b>url:</b>" + repositories[i].html_url;
        reposText.append(name, url, document.createElement('br'), document.createElement('br'));
    }
};
