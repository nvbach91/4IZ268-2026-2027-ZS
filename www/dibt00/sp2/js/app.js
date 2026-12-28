"use strict";

const App = {
  viewTitles: {
    explore: "Galerie",
    collections: "Kolekce",
    quiz: "Kvíz",
  },
  viewRequest: null,
  config: {
    baseApiUrl: "https://images-api.nasa.gov",
    pageSize: 12,
    maxSearchResults: 10000,
    numOfItemsRequiredForAQuiz: 4,
    numOfQuestionsInAQuiz: 10,
    collectionNameMaxLen: 80,
    imageTitleMaxLen: 150,
    imageNoteMaxLen: 1000,
  },
};

App.showMessage = (element, message, isError = false) => {
  element.text(message);
  element.toggleClass("text-danger", isError);
  element.toggleClass("text-secondary", !isError);
};

App.getImageTitle = (image) => image.customTitle || image.title;

App.formatDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Neuvedeno";

  return date.toLocaleDateString("cs-CZ", { timeZone: "UTC" });
};

App.formatSource = (image) => `Zdroj: NASA${image.credit ? ` / ${image.credit}` : ""} | ID: ${image.id}`;

App.createImagePlaceholder = () => $(`<div class="photo-placeholder">`).text("Náhled není dostupný");

App.createImage = (image, className = "") => {
  if (!image.thumbnail) return App.createImagePlaceholder();

  const element = $("<img>").attr({
    src: image.thumbnail,
    alt: App.getImageTitle(image) || "Fotografie NASA bez názvu",
    loading: "lazy",
  });
  element.addClass(className);
  element.one("error", () => element.replaceWith(App.createImagePlaceholder()));
  return element;
};

App.createPhotoCard = (image, buttonLabel, onClick) => {
  const card = $(`<article class="photo-card">`);
  const body = $(`<div class="photo-card-body">`);
  const button = $(`<button class="btn btn-sm btn-outline-primary" type="button">`);
  button.text(buttonLabel).on("click", onClick);
  body.append($("<h3>").text(App.getImageTitle(image) || "Bez názvu"), button);
  return card.append(App.createImage(image), body);
};

App.renderCollectionOptions = (select, collections) => {
  const options = [$("<option>").val("").text("Vyberte kolekci")];
  collections.forEach((collection) => {
    const option = $("<option>").val(collection.id);
    option.text(`${collection.name} (${collection.images.length})`);
    options.push(option);
  });
  select.empty().append(options);
};

App.updateUrl = (params, replace = false) => {
  const search = new URLSearchParams(params);
  const url = `${location.pathname}?${search}`;
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
};

App.updateNavigation = (viewName) => {
  App.navigationLinks.removeClass("active").removeAttr("aria-current");
  App.navigationLinks.filter(`[data-route="${viewName}"]`).addClass("active").attr("aria-current", "page");
  document.title = `SpaceGallery | ${App.viewTitles[viewName]}`;
};

App.showViewError = () => {
  const message = $(`<p class="alert alert-danger" role="alert">`).text("Stránku se nepodařilo načíst.");
  const retryButton = $(`<button class="btn btn-outline-primary" type="button">`);
  retryButton.text("Zkusit znovu").on("click", App.loadView);
  App.view.empty().append(message, retryButton);
};

App.loadView = async () => {
  App.view.off(".view");
  App.explore.request = null;
  const params = new URLSearchParams(location.search);
  let viewName = params.get("view") || "explore";
  if (!Object.hasOwn(App.viewTitles, viewName)) {
    viewName = "explore";
    params.set("view", viewName);
    App.updateUrl(params, true);
  }
  App.updateNavigation(viewName);
  const loader = $("<p>").append($(`<span class="spinner-border spinner-border-sm" aria-hidden="true">`), " Načítám…");
  App.view.empty().append(loader);

  const request = $.ajax({ url: `views/${viewName}.html`, cache: false });
  App.viewRequest = request;
  try {
    const html = await request;
    if (App.viewRequest !== request) return;

    App.view.html(html);
    switch (viewName) {
      case "explore":
        App.initExplore(params);
        break;
      case "collections":
        App.initCollections(params);
        break;
      case "quiz":
        App.initQuiz(params);
        break;
    }
    App.mainContent.trigger("focus");
  } catch {
    if (App.viewRequest === request) App.showViewError();
  }
};

App.bindNavigationEvents = () => {
  $("header").on("click", "a[data-route]", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;

    event.preventDefault();
    const viewName = $(event.currentTarget).attr("data-route");
    const params = { view: viewName };
    if (viewName === "explore" && App.explore.search) Object.assign(params, App.explore.search);

    App.updateUrl(params);
    App.loadView();
  });
  $(window).on("popstate", App.loadView);
};

App.init = () => {
  App.view = $("#view");
  App.mainContent = $("#main-content");
  App.navigationLinks = $("[data-route]");
  App.bindNavigationEvents();
  App.loadView();
};

if (window.jQuery) $(document).ready(() => App.init());
else document.getElementById("view").textContent = "Knihovnu jQuery se nepodařilo načíst. Zkontrolujte připojení a obnovte stránku.";
