"use strict";

App.collections = { selectedId: "", editedImageId: "" };

App.renderCollectionList = (collections) => {
  const buttons = collections.map((collection) => {
    const selected = collection.id === App.collections.selectedId;
    const button = $(`<button class="list-group-item list-group-item-action" type="button">`);
    button.text(`${collection.name} (${collection.images.length})`);
    button.toggleClass("active", selected);
    button.on("click", () => App.selectCollection(collection.id));
    return button;
  });
  App.collections.list.empty().append(buttons);
};

App.createCollectionCard = (image) => {
  const card = App.createPhotoCard(image, "Upravit", () => App.showImageEditor(image));
  const removeButton = $(`<button class="btn btn-sm btn-outline-danger" type="button">`);
  removeButton.text("Odebrat").on("click", () => App.removeCollectionImage(image.id));
  card.find(".photo-card-body").append(removeButton);
  if (image.note) card.find("h3").after($(`<p class="photo-note">`).text(image.note));

  return card;
};

App.renderCollectionImages = (collection) => {
  App.collections.actions.prop("hidden", !collection);
  App.collections.searchField.prop("hidden", !collection);
  if (!collection) {
    App.collections.heading.text("Žádná kolekce");
    App.collections.images.empty().append($("<p>").text("Vytvořte první kolekci."));
    return;
  }
  App.collections.heading.text(`${collection.name} (${collection.images.length} fotografií)`);

  const query = App.collections.searchInput.val().trim().toLocaleLowerCase("cs");
  const images = collection.images.filter((image) => App.getImageTitle(image).toLocaleLowerCase("cs").includes(query));
  App.collections.images.empty().append(images.map((image) => App.createCollectionCard(image)));

  if (!collection.images.length) {
    App.collections.images.append($("<p>").text("Kolekce je prázdná. Přidejte fotografii z galerie."));
  } else if (!images.length) {
    App.collections.images.append($("<p>").text("Nic nenalezeno."));
  }
};

App.renderCollections = () => {
  const collections = App.storage.read();
  const selected = collections.find((collection) => collection.id === App.collections.selectedId) || collections[0];
  App.collections.selectedId = selected?.id || "";
  App.renderCollectionList(collections);
  App.renderCollectionImages(selected);
};

App.resetCollectionPanels = () => {
  App.collections.renameForm.prop("hidden", true);
  App.collections.deleteConfirm.prop("hidden", true);
  App.collections.searchInput.val("");
  App.hideImageEditor();
};

App.selectCollection = (collectionId) => {
  App.collections.selectedId = collectionId;
  App.updateUrl({ view: "collections", collection: collectionId });
  App.collections.message.empty();
  App.resetCollectionPanels();
  App.renderCollections();
};

App.createCollection = (event) => {
  event.preventDefault();
  const result = App.storage.create(App.collections.nameInput.val());
  if (result.ok) {
    App.collections.nameInput.val("");
    App.collections.selectedId = result.id;
    App.updateUrl({ view: "collections", collection: result.id }, true);
    App.resetCollectionPanels();
    App.renderCollections();
  }

  App.showMessage(App.collections.message, result.ok ? "Kolekce vytvořena." : result.message, !result.ok);
};

App.showRenameForm = () => {
  const collection = App.storage.read().find((entry) => entry.id === App.collections.selectedId);
  App.collections.deleteConfirm.prop("hidden", true);
  App.collections.renameForm.prop("hidden", false);
  App.collections.renameInput.val(collection.name).trigger("focus");
};

App.renameCollection = (event) => {
  event.preventDefault();
  const result = App.storage.rename(App.collections.selectedId, App.collections.renameInput.val());
  if (result.ok) {
    App.collections.renameForm.prop("hidden", true);
    App.renderCollections();
  }

  App.showMessage(App.collections.message, result.ok ? "Kolekce přejmenována." : result.message, !result.ok);
};

App.showDeleteConfirm = () => {
  App.collections.renameForm.prop("hidden", true);
  App.collections.deleteConfirm.prop("hidden", false);
};

App.deleteCollection = () => {
  const result = App.storage.remove(App.collections.selectedId);
  if (result.ok) {
    App.collections.selectedId = "";
    App.updateUrl({ view: "collections" }, true);
    App.resetCollectionPanels();
    App.renderCollections();
  }

  App.showMessage(App.collections.message, result.ok ? "Kolekce smazána." : result.message, !result.ok);
};

App.removeCollectionImage = (imageId) => {
  const result = App.storage.removeImage(App.collections.selectedId, imageId);
  if (result.ok) {
    if (App.collections.editedImageId === imageId) App.hideImageEditor();
    App.renderCollections();
  }

  App.showMessage(App.collections.message, result.ok ? "Fotografie odebrána." : result.message, !result.ok);
};

App.showImageEditor = (image) => {
  App.collections.editedImageId = image.id;
  App.collections.editorEmpty.prop("hidden", true);
  App.collections.editorForm.prop("hidden", false);
  App.collections.editorPreview.empty().append(App.createImage(image, "detail-image"));
  App.collections.editorOriginal.text(`Původní název: ${image.title || "Bez názvu"}`);
  App.collections.editorTitle.val(App.getImageTitle(image));
  App.collections.editorNote.val(image.note || "");
  App.collections.editorMessage.empty();
  App.collections.editorTitle.trigger("focus");
};

App.hideImageEditor = () => {
  App.collections.editedImageId = "";
  App.collections.editorForm.prop("hidden", true);
  App.collections.editorEmpty.prop("hidden", false);
  App.collections.editorMessage.empty();
};

App.saveImageEdit = (event) => {
  event.preventDefault();
  const changes = {
    customTitle: App.collections.editorTitle.val().trim(),
    note: App.collections.editorNote.val().trim(),
  };
  const result = App.storage.updateImage(App.collections.selectedId, App.collections.editedImageId, changes);
  if (result.ok) App.renderCollections();

  App.showMessage(App.collections.editorMessage, result.ok ? "Uloženo." : result.message, !result.ok);
};

App.bindCollectionEvents = () => {
  App.view.on("submit.view", "#collection-form", App.createCollection);
  App.view.on("click.view", "#rename-collection", App.showRenameForm);
  App.view.on("submit.view", "#rename-form", App.renameCollection);
  App.view.on("click.view", "#rename-cancel", () => App.collections.renameForm.prop("hidden", true));
  App.view.on("click.view", "#delete-collection", App.showDeleteConfirm);
  App.view.on("click.view", "#delete-confirm-button", App.deleteCollection);
  App.view.on("click.view", "#delete-cancel", () => App.collections.deleteConfirm.prop("hidden", true));
  App.view.on("input.view", "#collection-search", App.renderCollections);
  App.view.on("submit.view", "#editor-form", App.saveImageEdit);
  App.view.on("click.view", "#editor-cancel", App.hideImageEditor);
};

App.initCollections = (params) => {
  App.collections.nameInput = App.view.find("#collection-name");
  App.collections.nameInput.attr("maxlength", App.config.collectionNameMaxLen);
  App.collections.message = App.view.find("#collection-message");
  App.collections.list = App.view.find("#collection-list");
  App.collections.heading = App.view.find("#selected-collection-heading");
  App.collections.actions = App.view.find("#collection-actions");
  App.collections.renameForm = App.view.find("#rename-form");
  App.collections.renameInput = App.view.find("#rename-name");
  App.collections.renameInput.attr("maxlength", App.config.collectionNameMaxLen);
  App.collections.deleteConfirm = App.view.find("#delete-confirm");
  App.collections.searchField = App.view.find("#collection-search-field");
  App.collections.searchInput = App.view.find("#collection-search");
  App.collections.images = App.view.find("#collection-images");
  App.collections.editorEmpty = App.view.find("#editor-empty");
  App.collections.editorForm = App.view.find("#editor-form");
  App.collections.editorPreview = App.view.find("#editor-preview");
  App.collections.editorOriginal = App.view.find("#editor-original");
  App.collections.editorTitle = App.view.find("#editor-title");
  App.collections.editorTitle.attr("maxlength", App.config.imageTitleMaxLen);
  App.collections.editorNote = App.view.find("#editor-note");
  App.collections.editorNote.attr("maxlength", App.config.imageNoteMaxLen);
  App.collections.editorMessage = App.view.find("#editor-message");
  App.collections.selectedId = params.get("collection") || "";
  App.collections.editedImageId = "";
  App.bindCollectionEvents();
  App.renderCollections();
};
