$(function () {
    const CLIENT_ID = 'Ov23liyIbSHEuVUNKWL0';
    const CLIENT_SECRET = ''; 

    const BASE_API_URL = 'https://api.github.com';
    const userProfileContainer = $('#user-profile');
    const repositoriesContainer = $('#repositories');
    const status = $('#status');
    let searchId = 0;

    const fetchUser = async (username) => {
        return $.ajax({
            url: `${BASE_API_URL}/users/${encodeURIComponent(username)}`,
            method: 'GET',
            dataType: 'json'
        });
    };

    const fetchRepositories = async (userLogin) => {
        const repositories = [];
        let page = 1;
        while (true) {
            const batch = await $.ajax({
                url: `${BASE_API_URL}/users/${encodeURIComponent(userLogin)}/repos`,
                method: 'GET',
                dataType: 'json',
                data: { per_page: 100, page: page, sort: 'full_name' }
            });
            repositories.push(...batch);
            if (batch.length < 100) return repositories;
            page++;
        }
    };

    const displayUser = (user) => {
        const title = $('<div>').addClass('profile-title').text(user.name || user.login);
        const avatar = $('<img>').addClass('avatar').attr({ src: user.avatar_url, alt: user.login });
        const link = $('<a>').addClass('profile-link').attr({ href: user.html_url, target: '_blank', rel: 'noopener noreferrer' }).text('View profile');
        const left = $('<div>').append(avatar, link);
        const right = $('<div>');
        const fields = [
            ['Login', user.login], ['Bio', user.bio], ['Location', user.location],
            ['Company', user.company], ['Email', user.email], ['Followers', user.followers],
            ['Registered', new Date(user.created_at).toLocaleDateString('cs-CZ')]
        ];
        fields.forEach(([label, value]) => {
            right.append($('<div>').addClass('info-row').append($('<span>').text(label), $('<strong>').text(value ?? 'Not available')));
        });
        right.append($('<div>').addClass('info-row').css('display', 'block').append($('<a>').attr('href', user.html_url).text(user.html_url)));
        userProfileContainer.empty().append(title, $('<div>').addClass('profile-grid').append(left, right));
    };

    const displayRepositories = (repositories) => {
        repositoriesContainer.empty().append($('<h2>').text('Repositories'), $('<p>').addClass('center').text(`This user has ${repositories.length} public repositories`));
        repositories.forEach(repo => {
            repositoriesContainer.append($('<div>').addClass('repo-row').append($('<span>').text(repo.name), $('<a>').attr({ href: repo.url, target: '_blank', rel: 'noopener noreferrer' }).text(repo.url)));
        });
    };

    $('#search-form').on('submit', async function (event) {
        event.preventDefault();
        const id = ++searchId;
        const username = $('#username').val().trim();
        userProfileContainer.empty();
        repositoriesContainer.empty();
        status.removeClass('error').text('');
        if (!username) { status.addClass('error').text('Enter a username.'); return; }
        status.text('Loading user...');
        let userLoaded = false;
        try {
            const user = await fetchUser(username);
            if (id !== searchId) return;
            displayUser(user);
            userLoaded = true;
            status.text('Loading repositories...');
            const repositories = await fetchRepositories(user.login);
            if (id !== searchId) return;
            displayRepositories(repositories);
            status.empty();
        } catch (err) {
            if (id !== searchId) return;
            console.error(err);
            let message = userLoaded ? 'Unable to load repositories.' : 'Unable to load user.';
            if (err.status === 404 && !userLoaded) message = 'User not found.';
            if (err.status === 403 || err.status === 429) message = 'GitHub API request denied or rate limit exceeded. Try again later.';
            status.addClass('error').text(message);
        }
    });
});
