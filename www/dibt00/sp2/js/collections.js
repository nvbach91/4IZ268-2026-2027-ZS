"use strict";

App.collections = { selectedId: "" };

App.renderCollectionList = (collections) => {
  const buttons = collections.map((collection) => {
    const selected = collection.id === App.collections.selectedId;
    const button = $(`<button class="list-group-item list-group-item-action" type="button">`);
    button.text(`${collection.name} (${collection.images.length})`);
    button.toggleClass("active", selected).attr("aria-pressed", String(selected));
    button.on("click", () => App.selectCollection(collection.id));
    return button;
  });
  App.collections.list.empty().append(buttons);
};

App.renderCollectionImages = (collection) => {
  if (!collection) {
    App.collections.heading.text("Zatím nemáte žádnou kolekci");
    App.collections.images.empty().append($("<p>").text("Vytvořte první kolekci pomocí formuláře."));
    return;
  }
  App.collections.heading.text(`${collection.name} (${collection.images.length} fotografií)`);

  App.collections.images.empty().append(
    collection.images.map((image) => App.createPhotoCard(image, "Odebrat", () => App.removeCollectionImage(image.id)))
  );

  if (!collection.images.length) {
    App.collections.images.append($("<p>").text("Kolekce je prázdná. Přidejte fotografii z galerie."));
  }
};

App.renderCollections = () => {
  const collections = App.readCollections();
  const selected = collections.find((collection) => collection.id === App.collections.selectedId) || collections[0];
  App.collections.selectedId = selected?.id || "";
  App.renderCollectionList(collections);
  App.renderCollectionImages(selected);
};

App.selectCollection = (collectionId) => {
  App.collections.selectedId = collectionId;
  App.updateUrl({ view: "collections", collection: collectionId });
  App.collections.message.empty();
  App.renderCollections();
};

App.createCollection = (event) => {
  event.preventDefault();
  const result = App.storage.create(App.collections.nameInput.val());
  if (result.ok) {
    App.collections.nameInput.val("");
    App.collections.selectedId = result.id;
    App.updateUrl({ view: "collections", collection: result.id }, true);
    App.renderCollections();
  }
  if (result.storageError) App.showStorageWarning(result.message);
  const message = result.ok ? "Kolekce byla vytvořena." : result.message;
  App.showMessage(App.collections.message, message, !result.ok);
};

App.removeCollectionImage = (imageId) => {
  const result = App.storage.removeImage(App.collections.selectedId, imageId);
  if (result.ok) App.renderCollections();
  if (result.storageError) App.showStorageWarning(result.message);

  const message = result.ok ? "Fotografie byla odebrána." : result.message;
  App.showMessage(App.collections.message, message, !result.ok);
};

App.initCollections = (params) => {
  App.collections.nameInput = App.view.find("#collection-name");
  App.collections.nameInput.attr("maxlength", App.validation.CollectionNameMaxLen)
  App.collections.message = App.view.find("#collection-message");
  App.collections.list = App.view.find("#collection-list");
  App.collections.heading = App.view.find("#selected-collection-heading");
  App.collections.images = App.view.find("#collection-images");
  App.collections.selectedId = params.get("collection") || "";
  App.view.on("submit.view", "#collection-form", App.createCollection);
  App.renderCollections();
};
