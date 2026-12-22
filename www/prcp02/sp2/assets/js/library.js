import { STORAGE_KEY } from './settings.js';

export function loadBooks() {
  const text = localStorage.getItem(STORAGE_KEY);
  if (text) {
    return JSON.parse(text);
  }
  return [];
}

function saveBooks(books) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

export function addBook(book) {
  const books = loadBooks();
  const exists = books.some((b) => b.id === book.id);
  if (!exists) {
    books.push({ id: book.id, title: book.title });
    saveBooks(books);
  }
}

export function removeBook(id) {
  const books = loadBooks().filter((b) => b.id !== id);
  saveBooks(books);
}
