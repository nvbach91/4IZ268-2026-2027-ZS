import { API_URL, API_KEY } from './settings.js';

export async function searchBooks(query) {
  const url = API_URL + '/search-books?query=' + encodeURIComponent(query) + '&number=10&api-key=' + API_KEY;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Request failed: ' + response.status);
  }
  return response.json();
}
