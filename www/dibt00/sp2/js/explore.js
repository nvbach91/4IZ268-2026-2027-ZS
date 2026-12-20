"use strict";

App.explore = {
  request: null,
  loading: false,
  search: null,
  selectedImage: null,
};

App.getSearchParams = (params) => ({
    q: (params.get("q") || "").trim(),
    yearStart: params.get("yearStart") || "",
    yearEnd: params.get("yearEnd") || "",
    page: params.get("page") || "1",
});

App.isValidYear = (year) => {
  if (!year) return true;

  const currentYear = new Date().getFullYear();
  return /^\d{4}$/.test(year) && Number(year) >= 1900 && Number(year) <= currentYear;
};

App.validateSearch = (search) => {
  if (!search.q || search.q.length > 150) {
    return "Zadejte hledaný výraz o délce 1 až 150 znaků.";
  }
  if (!App.isValidYear(search.yearStart) || !App.isValidYear(search.yearEnd)) {
    return `Zadejte celý rok od 1900 do ${new Date().getFullYear()}, nebo pole nechte prázdné.`;
  }
  if (search.yearStart && search.yearEnd && Number(search.yearStart) > Number(search.yearEnd)) {
    return "Rok \"od\" nesmí být vyšší než rok \"do\".";
  }
  if (!/^[1-9]\d{0,5}$/.test(search.page)) {
    return "Neplatné číslo stránky. Spusťte nové hledání.";
  }
  return "";
};

App.setExploreLoading = (loading) => {
  App.explore.loading = loading;
  App.explore.loader.prop("hidden", !loading);
  App.explore.searchButton.prop("disabled", loading);

  if (loading) App.explore.results.attr("aria-busy", "true");
  else App.explore.results.removeAttr("aria-busy");
};

App.renderSearchResults = (data) => {
  const cards = data.images.map((image) => App.createPhotoCard(image, "Detail", () => App.showPhotoDetail(image)));
  App.explore.results.empty().append(cards);

  let count = "Počet výsledků není dostupný";
  if (data.total !== null) count = `Nalezeno fotografií: ${data.total.toLocaleString("cs-CZ")}`;
  let message = `${count}. Na této stránce: ${data.images.length}.`;
  if (!data.images.length) {
    message = `${count}. Na této stránce nejsou fotografie. Zkuste jiné hledání nebo předchozí stránku.`;
  }
  App.showMessage(App.explore.message, message);
  const page = Number(App.explore.search.page);
  App.explore.pagination.prop("hidden", !data.images.length && page === 1);
  App.explore.previousButton.prop("disabled", page <= 1);
  App.explore.nextButton.prop("disabled", !data.hasNext);
  App.explore.pageLabel.text(`Strana ${page}`);
};

App.searchImages = async (search, updateHistory = false) => {
  if (App.explore.loading) return;
  const error = App.validateSearch(search);
  if (error) {
    App.showMessage(App.explore.message, error, true);
    return;
  }
  if (updateHistory) App.updateUrl({ view: "explore", ...search });
  App.explore.search = search;
  App.explore.selectedImage = null;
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
    App.showMessage(App.explore.message, "Fotografie se nepodařilo načíst z NASA. Zkontrolujte připojení a zkuste hledat znovu.", true);
  } finally {
    if (App.explore.request === request) {
      App.explore.request = null;
      App.setExploreLoading(false);
    }
  }
};

App.submitSearch = (event) => {
  event.preventDefault();
  if (App.explore.loading) return;

  if (App.explore.yearStartInput[0].validity.badInput || App.explore.yearEndInput[0].validity.badInput) {
    App.showMessage(App.explore.message, "Zadejte platný rok.", true);
    return;
  }
  App.searchImages({
    q: App.explore.queryInput.val().trim(),
    yearStart: App.explore.yearStartInput.val().trim(),
    yearEnd: App.explore.yearEndInput.val().trim(),
    page: "1",
  }, true);
};

App.changeSearchPage = (offset) => {
  if (App.explore.loading) return;
  App.searchImages({ ...App.explore.search, page: String(Number(App.explore.search.page) + offset) }, true);
};

App.renderSaveCollections = (selectedId = "") => {
  const collections = App.readCollections();
  App.renderCollectionOptions(App.explore.saveCollection, collections);
  App.explore.saveCollection.val(selectedId);
  App.explore.saveButton.prop("disabled", !collections.length);
  App.explore.saveMessage.empty();
  if (!collections.length) App.explore.saveMessage.text("Nejprve vytvořte kolekci v části Kolekce.");
};

App.showPhotoDetail = (image) => {
  App.explore.selectedImage = image;
  App.explore.detailEmpty.prop("hidden", true);
  App.explore.detailContent.prop("hidden", false);
  App.explore.detailPreview.empty().append(App.createImage(image, "detail-image"));
  App.explore.detailTitle.text(image.title || "Bez názvu");
  const date = new Date(image.date);
  let dateLabel = "Neuvedeno";
  if (!Number.isNaN(date.getTime())) {
    dateLabel = date.toLocaleDateString("cs-CZ", { timeZone: "UTC" });
  }
  App.explore.detailDate.text(`Datum: ${dateLabel}`);
  const credit = image.credit ? ` / ${image.credit}` : "";
  App.explore.detailSource.text(`Zdroj: NASA${credit} | ID: ${image.id}`);
  App.explore.detailDescription.text(image.description || "Popis není k dispozici.");
  App.renderSaveCollections();
};

App.saveSelectedImage = (event) => {
  event.preventDefault();
  if (!App.explore.selectedImage) return;
  const collectionId = App.explore.saveCollection.val();
  const result = App.storage.addImage(collectionId, App.explore.selectedImage);
  if (result.ok) App.renderSaveCollections(collectionId);
  if (result.storageError) App.showStorageWarning(result.message);
  const message = result.ok ? "Fotografie byla uložena do kolekce." : result.message;
  App.showMessage(App.explore.saveMessage, message, !result.ok);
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
  if (params.has("q")) {
    App.searchImages(search);
  } else {
    App.showMessage(App.explore.message, "Zadejte výraz pro hledání fotografií.");
  }
};
