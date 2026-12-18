import { fetchPhotos } from './network.js';
import { displayPhotos } from './renders.js';

(async () => {
    try {
        const photos = await fetchPhotos();
        displayPhotos(photos);
    } catch (err) {
        console.error(err);
    }
})();