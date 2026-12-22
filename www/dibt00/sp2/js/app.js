"use strict";

const App = {
  viewTitles: {
    explore: "Galerie",
    collections: "Kolekce",
    quiz: "Kvíz",
  },
  viewRequest: null,
  validation: {
    NumOfItemsRequiredForAQuiz: 4,
    CollectionNameMaxLen: 80,
  }
};

App.showMessage = (element, message, isError = false) => {
  element.text(message);
  element.toggleClass("text-danger", isError);
  element.toggleClass("text-secondary", !isError);
};

App.showStorageWarning = (message = "") => App.storageWarning.text(message).prop("hidden", !message);

App.readCollections = () => {
  const result = App.storage.read();
  App.showStorageWarning(result.message);

  return result.collections;
};

App.createImagePlaceholder = () =>
  $(`<div class="photo-placeholder" role="img">`)
    .attr("aria-label", "Náhled fotografie není dostupný")
    .text("Náhled není dostupný");

App.createImage = (image, className = "") => {
  const source = App.getImageUrl(image.thumbnail);
  if (!source) return App.createImagePlaceholder();

  const element = $("<img>").attr({
    src: source,
    alt: image.title || "Fotografie NASA bez názvu",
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
  body.append($("<h3>").text(image.title || "Bez názvu"), button);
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
  if (replace) {
    history.replaceState(null, "", url);
  } else {
    history.pushState(null, "", url);
  }
};

App.updateNavigation = (viewName) => {
  App.navigationLinks.each((index, element) => {
    const link = $(element);
    const active = link.attr("data-route") === viewName;
    link.toggleClass("active", active);
    if (active) {
      link.attr("aria-current", "page");
    } else {
      link.removeAttr("aria-current");
    }
  });
  document.title = `SpaceGallery | ${App.viewTitles[viewName]}`;
};

App.cancelRequests = () => {
  const viewRequest = App.viewRequest;
  const searchRequest = App.explore.request;
  App.viewRequest = null;
  App.explore.request = null;
  App.explore.loading = false;
  if (viewRequest) viewRequest.abort();
  if (searchRequest) searchRequest.abort();
};

App.showViewError = () => {
  const message = $(`<p class="alert alert-danger" role="alert">`);
  message.text("Stránku se nepodařilo načíst. Zkontrolujte připojení a zkuste to znovu.");
  const retryButton = $(`<button class="btn btn-outline-primary" type="button">`);
  retryButton.text("Zkusit znovu").on("click", App.loadView);
  App.view.empty().append(message, retryButton);
};

App.loadView = async () => {
  App.cancelRequests();
  App.view.off(".view");
  const params = new URLSearchParams(location.search);
  let viewName = params.get("view") || "explore";
  if (!Object.hasOwn(App.viewTitles, viewName)) {
    viewName = "explore";
    params.set("view", viewName);
    App.updateUrl(params, true);
  }
  App.updateNavigation(viewName);
  const loader = $(`<p role="status">`);
  loader.append($(`<span class="spinner-border spinner-border-sm" aria-hidden="true">`), " Načítání stránky…");
  App.view.attr("aria-busy", "true").empty().append(loader);

  const request = $.ajax({ url: `views/${viewName}.html`, dataType: "html", timeout: 10000 });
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
    if (App.viewRequest !== request) return;
    App.showViewError();
  } finally {
    if (App.viewRequest === request) {
      App.viewRequest = null;
      App.view.removeAttr("aria-busy");
    }
  }
};

App.bindNavigationEvents = () => {
  $("header").on("click", "a[data-route]", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;

    event.preventDefault();
    const viewName = $(event.currentTarget).attr("data-route");
    const params = { view: viewName };
    if (viewName === "explore" && App.explore.search) Object.assign(params, App.explore.search);

    App.updateUrl(params);
    App.loadView();
  });
  $(window).on("popstate", App.loadView);
  $(window).on("storage", (event) => {
    const key = event.originalEvent.key;
    if (key === App.storage.key || key === null) App.loadView();
  });
};

App.init = () => {
  App.view = $("#view");
  App.mainContent = $("#main-content");
  App.storageWarning = $("#storage-warning");
  App.navigationLinks = $("[data-route]");
  App.bindNavigationEvents();
  App.loadView();
};

if (window.jQuery) $(document).ready(() => App.init());
else document.getElementById("view").textContent = "Knihovnu jQuery se nepodařilo načíst. Zkontrolujte připojení a obnovte stránku.";
