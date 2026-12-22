
const addForm = document.querySelector('#adds-form')
const div = document.querySelector('div');
const spinner = document.createElement('span');
spinner.classList.add('spinner');

addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(addForm);
    const addQuery = formData.get('add');
    try {
        div.appendChild(spinner);
        const books = await getBooks(addQuery);
        let book = books.slice(0, 11);
        console.log(book);
        const covers = await getCovers(addQuery);
        spinner.remove();
        let cover = covers.slice(0, 11);
        console.log(cover);
    } catch (err) {
        console.error(err);
    }
});

const getBooks = async (query) => {
    const url = `https://openlibrary.org/search.json?q=${query}`;
    const response = await axios.get(url, query);
    return response.data.docs;
};
const getCovers = async (query) => {
    const url = `https://openlibrary.org/search.json?q=${query}`;
    const response = await axios.get(url, query)

    const books = response.data.docs;
    let g = books.slice(0, 11);

   

    g.forEach(book => {
    const coverImage = document.createElement('img');
    coverImage.src = src = `https://covers.openlibrary.org/b/id/${book.cover_i}-M.jpg`;
    coverImage.height = '100';
    div.appendChild(coverImage);
    });

    

    return response.data.docs.map(book => book.cover_i);

};

