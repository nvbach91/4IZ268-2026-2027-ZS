export const createPhotoElement = (photo) => {
    const photoElement = document.createElement('img');
    photoElement.alt = photo.title;
    photoElement.src = photo.thumbnailUrl;
    return photoElement;
};