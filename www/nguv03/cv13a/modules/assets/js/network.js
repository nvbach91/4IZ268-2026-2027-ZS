export const fetchPhotos = async () => {
    const resp = await axios.get('https://jsonplaceholder.typicode.com/photos');
    return resp.data;
};