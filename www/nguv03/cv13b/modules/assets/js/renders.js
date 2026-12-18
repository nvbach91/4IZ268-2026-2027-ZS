import { photosContainer } from './elements.js';
import { createPhotoElement } from './components.js';

export const displayPhotos = (photos) => {
    const photoElements = [];
    for (const photo of photos) {
        const photoElement = createPhotoElement(photo);
        photoElements.push(photoElement);
    }
    photosContainer.append(...photoElements);
};