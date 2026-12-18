export const fetchPhotos = async () => {
    const response = await axios.get('https://jsonplaceholder.typicode.com/photos');
    return response.data;
};