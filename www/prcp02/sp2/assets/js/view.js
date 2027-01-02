import { searchResults, myBooks } from "./dom.js";
import { addBook, loadBooks, removeBook } from "./library.js";

function createItem(title, buttonText, onClick) {
  const item = document.createElement("li");
  item.textContent = title + " ";
  const button = document.createElement("button");
  button.textContent = buttonText;
  button.addEventListener("click", onClick);
  item.append(button);
  return item;
}

export function renderSearchResults(books) {
  searchResults.innerHTML = "";
  books.forEach((book) => {
    const item = createItem(book.title, "Pridat", () => {
      addBook(book);
      renderMyBooks();
    });
    searchResults.append(item);
  });
}

export function renderMyBooks() {
  myBooks.innerHTML = "";
  loadBooks().forEach((book) => {
    const item = createItem(book.title, "Odstranit", () => {
      removeBook(book.id);
      renderMyBooks();
    });
    myBooks.append(item);
  });
}
