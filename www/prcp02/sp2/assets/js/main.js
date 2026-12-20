import { searchForm, searchInput, status } from "./dom.js";
import { searchBooks } from "./api.js";
import { renderSearchResults, renderMyBooks } from "./view.js";

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  status.textContent = "Vyhledavani...";
  try {
    const data = await searchBooks(searchInput.value);
    const books = data.books.flat();
    status.textContent = "Nalezeno " + data.available + " knih";
    renderSearchResults(books);
  } catch (error) {
    status.textContent = "Something went wrong (API key, limit or network).";
  }
});

renderMyBooks();
