// Příklad volání na GitHub API
const CLIENT_ID = 'Ov23li0SweVvh4DCMKGa';
const CLIENT_SECRET = 'aec246467d8e611063fba244326cde2f3a239b46';
const BASE_API_URL = 'https://api.github.com';

// wait for the page to load, then execute the main processes
$(document).ready(() => {
    // DOM Caching (uložení elementů do proměnných)
    const $searchForm = $('#search-form');
    const $usernameInput = $('input[name="username"]');
    const $userRepos = $('#user-repos');
    const $userProfileContainer = $('#user-profile');
    const $repositoriesList = $('#repositories');
    const $errorMessage = $('#error-message');

    // Pomocné sestavení URL parametrů pro autentizaci
    const getAuthParams = () => {
        if (CLIENT_ID && CLIENT_SECRET) {
            return `?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}`;
        }
        return '';
    };

    // 1. Načtení dat o uživateli
    const fetchUser = async (username) => {
        const url = `${BASE_API_URL}/users/${username}${getAuthParams()}`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("User not found");
        }
        return await response.json();
    };

    // 2. Načtení seznamu repozitářů uživatele
    const fetchRepositories = async (userLogin) => {
        const url = `${BASE_API_URL}/users/${userLogin}/repos${getAuthParams()}`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Repositories not found");
        }
        return await response.json();
    };

    // 3. Vykreslení karty uživatele
    const displayUser = (user) => {
        const formattedDate = new Date(user.created_at).toLocaleDateString("cs-CZ");

        $('#user-header').text(user.login);
        $('#user-avatar').attr('src', user.avatar_url);
        $('#user-login').text(user.login);
        $('#user-bio').text(user.bio || 'N/A');
        $('#user-location').text(user.location || 'N/A');
        $('#user-email').text(user.email || 'N/A');
        $('#user-followers').text(user.followers);
        $('#user-registered').text(formattedDate);

        $('#user-link').attr('href', user.html_url).text(user.html_url);
        $('#user-btn-link').attr('href', user.html_url);

        $userProfileContainer.removeClass('hidden');
    };

    // 4. Vykreslení seznamu repozitářů
    const displayRepositories = (repositories) => {
        $repositoriesList.empty();

        if (!repositories || repositories.length === 0) {
            $repositoriesList.append('<li>This user has no public repositories.</li>');
        } else {
            repositories.forEach((repo) => {
                const itemHtml = `
                    <li>
                        <span>${repo.name}</span>
                        <a href="${repo.html_url}" target="_blank">${repo.html_url}</a>
                    </li>
                `;
                $repositoriesList.append(itemHtml);
            });
        }

        $userRepos.removeClass('hidden');
    };

    // 5. Obsluha formuláře (spustí se po kliknutí na Find)
    $searchForm.on('submit', async (event) => {
        event.preventDefault();

        const username = $usernameInput.val().trim();
        if (!username) return;

        // Skryjeme staré zprávy i výsledky před novým vyhledáváním
        $errorMessage.addClass('hidden');
        $userProfileContainer.addClass('hidden');
        $userRepos.addClass('hidden');

        try {
            // Načtení uživatele
            const userData = await fetchUser(username);
            displayUser(userData);

            // Načtení repozitáře
            const reposData = await fetchRepositories(userData.login);
            displayRepositories(reposData);

        } catch (err) {
            console.error(err);
            // případné zobrazení chybové hlášky
            $errorMessage.removeClass('hidden');
        }
    });
});