
const BASE_API_URL = 'https://api.github.com';
const userProfileContainer = $('#user-profile');
const repositoriesContainer = $('#repositories');
const message = $('<p>').attr('id', 'message');

const fetchUser = async (username) => {

    const url = `${BASE_API_URL}/users/${username}`;
    const response = await $.ajax({url: url, method: 'GET', dataType: 'json'});

    console.log(response);
    return response;
};

const fetchRepositories = async (userLogin) => {

    const url = `${BASE_API_URL}/users/${userLogin}/repos`;
    const response = await $.ajax({url: url, method: 'GET', dataType: 'json', data: {sort: 'updated', per_page: 100}});

    return response;
};


const displayUser = (user) => {

    const table = $('<table>');

    const addRow = (label, value) => {
        const row = $('<tr>');
        row.append($('<td>').text(label + ':'));
        row.append($('<td>').append(value));

        table.append(row);
    };

    const profile = $('<div>').addClass('profile');
    const profileAvatar = $('<img>').addClass('avatar').attr('src', user.avatar_url).attr('alt', 'GitHub avatar').attr('height', '100');
    const info = $('<div>').addClass('profile-info');

    const name = $('<h2>').text(user.name || user.login);

    addRow('Username', user.login);
    addRow('Bio', user.bio ? user.bio : 'This user has no bio yet');
    addRow('Location', user.location ? user.location : 'Not specified');
    addRow('Followers', user.followers);
    addRow('Following', user.following);
    const githubLink = $('<a>').attr('href', user.html_url).text(user.html_url);
    addRow('Github link', githubLink);
    addRow('Repositories', user.public_repos);
    
    info.append(name, table);
    profile.append(profileAvatar, info);
    
    userProfileContainer.append(profile);
};


const displayRepositories = (repositories) => {

    const heading = $('<h2>').text('User\'s repositories');

    repositoriesContainer.append(heading);

    if (repositories.length === 0) {
        repositoriesContainer.append($('<p>').text('The user has no public repositories.'));
        return;
    }

    repositories.forEach((repo) => {

        const repoElement = $('<div>').addClass('repo');
        const repoName = $('<h3>');
        const repoLink = $('<a>').attr('href', repo.html_url).attr('target', '_blank').text(repo.name);

        repoName.append(repoLink);

        const description = $('<p>').addClass('repo-description').text(repo.description || 'No description');

        const details = $('<p>').addClass('repo-details').text('Watchers: ' + repo.watchers_count + ' | Issues: ' + repo.open_issues_count);

        repoElement.append(repoName, description, details);

        repositoriesContainer.append(repoElement);

    });

};

$('#search-form').on('submit', async(e) => {
    e.preventDefault();

    userProfileContainer.empty();
    repositoriesContainer.empty();

    const username = $('#username').val().trim();

    if (!username) {
        userProfileContainer.append(message);
        $('#message').addClass('warning').text('Please add a Github username first.');
        return;
    }

    userProfileContainer.append(message);
    $('#message').text('Loading...');
    try {
        const userResp = await fetchUser(username);
        displayUser(userResp);

        const repositoriesResp = await fetchRepositories(userResp.login);
        $('#message').text('');
        displayRepositories(repositoriesResp);
        
    } catch (err) {
        console.error(err);

    }

});

