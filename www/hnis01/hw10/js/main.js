/**
 * Git The Hub
 */
// It is best practice to create variables and functions under one object to avoid global polution

const profileCOntainer = document.querySelector('#user-profile')
const repoContainer = document.querySelector('#repositories')
const form = document.querySelector('#search-form')

// INSERT CLIENT ID FROM GITHUB
const client_id = 'Ov23lio3wV8viP4FGDPW';
// INSERT CLIENT SECRET FROM GITHUB
const client_secret = 'a673a8b38efb3f4fa4fb6b9d9ef2d02448d113f8';

const baseApiUrl = 'https://api.github.com';

form.addEventListener(('submit'), async (e) => {
    e.preventDefault();
    profileCOntainer.innerHTML = '';
    repoContainer.innerHTML = '';
    try {
        const formData = new FormData(form);
        const username = formData.get('username');
        const user = await fetchUser(username);
        renderUser(user)
        const repos = await fetchRepositories(user.login);
        renderRepositories(repos);
    } catch (err) {
        console.error(err);
        profileCOntainer.textContent = 'User not found';
    }
    form.reset();
});


const fetchUser = async (username) => {
    // sestavujeme URL, který obsahuje parametry CLIENT_ID a CLIENT_SECRET
    // každý parametr se určuje v podobě klíč=hodnota, parametry se oddělují ampersandem, 
    // na začátek přidáme otazník
    // např. ?client_id=abcdef&client_secret=fedcba
    const url = `${baseApiUrl}/users/${username}?client_id=${client_id}&client_secret=${client_secret}`;
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
    }

    const user = await response.json();
    return user;
};


// render the user's information
const renderUser = (user) => {
    const nameContainer = document.createElement('div')
    nameContainer.textContent = user.name;
    nameContainer.classList.add('profile-name');
    const mainContainer = document.createElement('div')
    mainContainer.classList.add('profile-main');
    const imgContainer = document.createElement('div')
    const img = document.createElement('img');
    imgContainer.classList.add('profile-image');
    img.src = user.avatar_url;

    const button = document.createElement('a')
    imgContainer.append(img);

    const infoContainer = document.createElement('div')
    infoContainer.classList.add('profile-info');

    /* add classes */
    const login = document.createElement('div')
    login.innerHTML = `Login: <strong>${user.login}</strong>`
    const bio = document.createElement('div')
    bio.innerHTML = `Bio: <strong>${user.bio}</strong>`
    const location = document.createElement('div')
    location.innerHTML = `Location: <strong>${user.location}</strong>`
    const email = document.createElement('div')
    email.innerHTML = `Email: <strong>${user.email}</strong>`
    const followers = document.createElement('div')
    followers.innerHTML = `Follower: <strong>${user.followers}</strong>`
    const registered = document.createElement('div')
    registered.innerHTML = `Registered: <strong> ${user.created_at}</strong>`
    const link = document.createElement('a');
    link.href = user.html_url;
    link.textContent = user.html_url;
    link.target = '_blank';

    login.classList.add('info-row');
    bio.classList.add('info-row');
    location.classList.add('info-row');
    followers.classList.add('info-row');
    registered.classList.add('info-row');
    link.classList.add('info-row');

    infoContainer.append(login);
    infoContainer.append(bio);
    infoContainer.append(location);
    infoContainer.append(followers);
    infoContainer.append(registered);
    infoContainer.append(link);

    mainContainer.append(imgContainer);
    mainContainer.append(infoContainer);

    profileCOntainer.append(nameContainer);
    profileCOntainer.append(mainContainer);

};

// a function that fetches repositories of users based on their username
const fetchRepositories = async (username) => {
    const url = `${baseApiUrl}/users/${username}/repos`;
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
    }
    repos = await response.json();
    console.log(repos);
    return repos;
};

const renderRepositories = (repos) => {

    const rendered = [];
    for (const repo of repos) {
        const container = document.createElement('li');

        const name = document.createElement('span');
        name.textContent = repo.name;

        const link = document.createElement('a');
        link.href = repo.html_url;
        link.textContent = repo.html_url;
        link.target = '_blank';

        container.append(name, link);
        container.classList.add('info-row');
        rendered.push(container);
    }
    repoContainer.append(...rendered);

}

const init = () => {

};

// wait for the page to load, then execute the main processes
$(document).ready(() => {
    init();
});
