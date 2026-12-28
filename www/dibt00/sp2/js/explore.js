"use strict";

App.explore = {
  request: null,
  search: null,
  selectedImage: null,
};

App.getSearchParams = (params) => ({
  q: (params.get("q") || "").trim(),
  yearStart: params.get("yearStart") || "",
  yearEnd: params.get("yearEnd") || "",
  page: params.get("page") || "1",
});

App.isValidYear = (year) => !year || (/^\d{4}$/.test(year) && year >= 1900 && year <= new Date().getFullYear());

App.validateSearch = (search) => {
  if (!search.q) return "Zadejte hledaný výraz.";
  if (!App.isValidYear(search.yearStart) || !App.isValidYear(search.yearEnd)) return `Rok musí být mezi 1900 a ${new Date().getFullYear()}.`;
  if (search.yearStart && search.yearEnd && Number(search.yearStart) > Number(search.yearEnd)) return "Rok od nesmí být vyšší než rok do.";

  return "";
};

App.setExploreLoading = (loading) => {
  App.explore.loader.prop("hidden", !loading);
  App.explore.searchButton.prop("disabled", loading);
};

App.renderSearchResults = (data) => {
  const cards = data.images.map((image) => App.createPhotoCard(image, "Detail", () => App.showPhotoDetail(image)));
  App.explore.results.empty().append(cards);

  const page = Number(App.explore.search.page);
  const pageCount = Math.max(1, Math.min(Math.ceil(data.total / App.config.pageSize), Math.floor(App.config.maxSearchResults / App.config.pageSize)));
  const message = data.images.length ? `Nalezeno fotografií: ${data.total.toLocaleString("cs-CZ")}.` : "Nic nenalezeno. Zkuste jiný výraz.";
  App.showMessage(App.explore.message, message);
  App.explore.pagination.prop("hidden", !data.images.length);
  App.explore.previousButton.prop("disabled", page <= 1);
  App.explore.nextButton.prop("disabled", page >= pageCount);
  App.explore.pageLabel.text(`Strana ${page} / ${pageCount}`);
};

App.searchImages = async (search, updateHistory = false) => {
  const error = App.validateSearch(search);
  if (error) return App.showMessage(App.explore.message, error, true);

  if (updateHistory) App.updateUrl({ view: "explore", ...search });
  App.explore.search = search;
  App.explore.detailContent.prop("hidden", true);
  App.explore.detailEmpty.prop("hidden", false);
  App.explore.results.empty();
  App.explore.pagination.prop("hidden", true);
  App.explore.message.empty();
  App.setExploreLoading(true);

  const request = App.fetchImages(search);
  App.explore.request = request;
  try {
    const response = await request;
    if (App.explore.request !== request) return;
    App.renderSearchResults(App.normalizeSearchResponse(response));
  } catch {
    if (App.explore.request !== request) return;
    App.showMessage(App.explore.message, "Nepodařilo se načíst fotografie. Zkuste to znovu.", true);
  }
  App.setExploreLoading(false);
};

App.submitSearch = (event) => {
  event.preventDefault();
  App.searchImages({
    q: App.explore.queryInput.val().trim(),
    yearStart: App.explore.yearStartInput.val().trim(),
    yearEnd: App.explore.yearEndInput.val().trim(),
    page: "1",
  }, true);
};

App.changeSearchPage = (offset) => App.searchImages({ ...App.explore.search, page: String(Number(App.explore.search.page) + offset) }, true);

App.renderSaveCollections = (selectedId = "") => {
  const collections = App.storage.read();
  App.renderCollectionOptions(App.explore.saveCollection, collections);
  App.explore.saveCollection.val(selectedId);
  App.explore.saveButton.prop("disabled", !collections.length);
  App.explore.saveMessage.empty();
  if (!collections.length) App.explore.saveMessage.text("Nejprve vytvořte kolekci.");
};

App.showPhotoDetail = (image) => {
  App.explore.selectedImage = image;
  App.explore.detailEmpty.prop("hidden", true);
  App.explore.detailContent.prop("hidden", false);
  App.explore.detailPreview.empty().append(App.createImage(image, "detail-image"));
  App.explore.detailTitle.text(image.title || "Bez názvu");
  App.explore.detailDate.text(`Datum: ${App.formatDate(image.date)}`);
  App.explore.detailSource.text(App.formatSource(image));
  App.explore.detailDescription.text(image.description || "Bez popisu.");
  App.renderSaveCollections();
};

App.saveSelectedImage = (event) => {
  event.preventDefault();
  const collectionId = App.explore.saveCollection.val();
  const result = App.storage.addImage(collectionId, App.explore.selectedImage);
  if (result.ok) App.renderSaveCollections(collectionId);

  App.showMessage(App.explore.saveMessage, result.ok ? "Fotografie uložena do kolekce." : result.message, !result.ok);
};

App.bindExploreEvents = () => {
  App.view.on("submit.view", "#search-form", App.submitSearch);
  App.view.on("submit.view", "#save-form", App.saveSelectedImage);
  App.view.on("click.view", "#previous-page", () => App.changeSearchPage(-1));
  App.view.on("click.view", "#next-page", () => App.changeSearchPage(1));
};

App.initExplore = (params) => {
  App.explore.queryInput = App.view.find("#search-query");
  App.explore.yearStartInput = App.view.find("#year-start");
  App.explore.yearEndInput = App.view.find("#year-end");
  App.explore.searchButton = App.view.find("#search-form button");
  App.explore.message = App.view.find("#search-message");
  App.explore.loader = App.view.find("#search-loader");
  App.explore.results = App.view.find("#search-results");
  App.explore.pagination = App.view.find(".pagination-bar");
  App.explore.previousButton = App.view.find("#previous-page");
  App.explore.nextButton = App.view.find("#next-page");
  App.explore.pageLabel = App.view.find("#page-label");
  App.explore.detailEmpty = App.view.find("#detail-empty");
  App.explore.detailContent = App.view.find("#detail-content");
  App.explore.detailPreview = App.view.find("#detail-preview");
  App.explore.detailTitle = App.view.find("#detail-title");
  App.explore.detailDate = App.view.find("#detail-date");
  App.explore.detailSource = App.view.find("#detail-source");
  App.explore.detailDescription = App.view.find("#detail-description");
  App.explore.saveCollection = App.view.find("#save-collection");
  App.explore.saveButton = App.view.find("#save-form button");
  App.explore.saveMessage = App.view.find("#save-message");
  const search = App.getSearchParams(params);
  App.explore.queryInput.val(search.q);
  App.explore.yearStartInput.val(search.yearStart);
  App.explore.yearEndInput.val(search.yearEnd);
  App.explore.yearStartInput.add(App.explore.yearEndInput).attr("max", new Date().getFullYear());
  App.bindExploreEvents();
  if (params.has("q")) App.searchImages(search);
  else App.showMessage(App.explore.message, "Zadejte, co chcete hledat.");
};
