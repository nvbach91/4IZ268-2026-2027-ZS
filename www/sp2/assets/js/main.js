$(document).ready(() => {
    const apiUrl = 'https://itunes.apple.com/search';

    const $searchForm = $('#search-form');
    const $searchInput = $('#search-input');
    const $searchButton = $('#search-button');
    const $resultsSection = $('#results-section');
    const $resultsHeading = $('#results-heading');
    const $resultsList = $('#results-list');
    const $spinner = $('#spinner');

    const setLoading = (isLoading) => {
        if (isLoading) {
            $spinner.removeClass('hidden');
            $searchButton.prop('disabled', true);
        } else {
            $spinner.addClass('hidden');
            $searchButton.prop('disabled', false);
        }
    };

    const createTrackElement = (track) => {
        const $article = $('<article>', { class: 'track-item' });
        const $info = $('<div>', { class: 'track-info' });
        const $cover = $('<img>', {
            class: 'track-cover',
            src: track.artworkUrl100,
            alt: `Obal alba ${track.collectionName || track.trackName}`
        });
        const $details = $('<div>');
        const $title = $('<p>', {
            class: 'track-title',
            text: track.trackName
        });
        const $artist = $('<p>', {
            class: 'track-artist',
            text: `${track.artistName} – ${track.collectionName || 'Singl'}`
        });

        $details.append($title, $artist);
        $info.append($cover, $details);
        $article.append($info);

        return $article;
    };

    const renderResults = (tracks) => {
        if (tracks.length === 0) {
            const $emptyMessage = $('<p>', {
                class: 'empty-state',
                text: 'Nebyly nalezeny žádné skladby.'
            });
            $resultsList.empty().append($emptyMessage);
            return;
        }

        const trackElements = [];
        tracks.forEach((track) => {
            trackElements.push(createTrackElement(track));
        });

        $resultsList.empty().append(trackElements);
    };

    const fetchTracks = async (query) => {
        $resultsSection.removeClass('hidden');
        $resultsHeading.text(`Výsledky pro „${query}“`);
        $resultsList.empty();
        setLoading(true);

        try {
            const response = await $.ajax({
                url: apiUrl,
                method: 'GET',
                data: {
                    term: query,
                    entity: 'song',
                    limit: 10
                },
                dataType: 'jsonp',
                timeout: 10000
            });

            const tracks = response.results || [];
            renderResults(tracks);
        } catch (error) {
            console.error('Failed to fetch tracks:', error);
            Swal.fire({
                icon: 'error',
                title: 'Chyba při načítání',
                text: 'Nepodařilo se načíst skladby z iTunes API. Zkuste to prosím znovu.'
            });
        } finally {
            setLoading(false);
        }
    };

    $searchForm.on('submit', (event) => {
        event.preventDefault();
        const query = $searchInput.val().trim();

        if (query.length < 2) {
            Swal.fire({
                icon: 'warning',
                title: 'Neplatné zadání',
                text: 'Zadejte prosím alespoň 2 znaky.'
            });
            return;
        }

        fetchTracks(query);
    });
});
