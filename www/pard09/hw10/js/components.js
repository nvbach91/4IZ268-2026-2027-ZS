// Builds jQuery elements. They are not added to the page here, renders.js does that.
import { formatDate } from './utils.js';

export const createLoader = () => $('<div>').addClass('loader');

// Basic information about a user
export const createUserCard = (user) => {
    const details = [];
    if (user.location) details.push(`Location: ${user.location}`);
    if (user.company) details.push(`Company: ${user.company}`);
    details.push(`Joined: ${formatDate(user.created_at)}`);

    const stats = $('<ul>').addClass('stats');
    [
        ['Public repos', user.public_repos],
        ['Followers', user.followers],
        ['Following', user.following],
    ].forEach(([label, value]) => {
        stats.append(
            $('<li>')
                .append($('<span>').addClass('stat-label').text(label))
                .append($('<strong>').text(String(value)))
        );
    });

    const titleGroup = $('<div>').append(
        $('<h2>').append(
            $('<a>')
                .attr({ href: user.html_url, target: '_blank', rel: 'noopener noreferrer' })
                .text(user.name || user.login)
        )
    );
    if (user.name) {
        titleGroup.append($('<p>').addClass('login').text(`@${user.login}`));
    }

    const header = $('<div>')
        .addClass('user-header')
        .append(titleGroup)
        .append(
            $('<a>')
                .addClass('profile-link')
                .attr({ href: user.html_url, target: '_blank', rel: 'noopener noreferrer' })
                .text('View on GitHub ↗')
        );

    const detailsRow = $('<div>').addClass('details');
    details.forEach((detail) => {
        detailsRow.append($('<span>').addClass('detail-item').text(detail));
    });

    const info = $('<div>').addClass('user-info').append(header);
    if (user.bio) info.append($('<p>').addClass('bio').text(user.bio));
    info.append(detailsRow);
    info.append(stats);

    return $('<div>')
        .addClass('user-card')
        .append(
            $('<img>')
                .addClass('avatar')
                .attr({ src: user.avatar_url, alt: `${user.login} avatar`, width: 120, height: 120 })
        )
        .append(info);
};

// One repository in the list
export const createRepositoryItem = (repo) => {
    const meta = $('<div>').addClass('repo-meta');
    if (repo.language) {
        meta.append($('<span>').addClass('repo-lang').text(repo.language));
    }
    meta.append($('<span>').text(`${repo.stargazers_count} stars`));
    meta.append($('<span>').text(`${repo.forks_count} forks`));

    const item = $('<li>').addClass('repo');
    item.append(
        $('<a>')
            .attr({ href: repo.html_url, target: '_blank', rel: 'noopener noreferrer' })
            .text(repo.name)
    );
    if (repo.description) item.append($('<p>').text(repo.description));
    item.append(meta);
    return item;
};
