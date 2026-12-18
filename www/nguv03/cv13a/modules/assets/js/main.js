import { fetchPhotos } from './network.js';
import { displayPhotos } from './renders.js';
(async () => {
    const photos = await fetchPhotos();
    displayPhotos(photos);
})();