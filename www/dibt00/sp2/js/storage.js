"use strict";

App.storage = {};
App.storage.key = "spacegallery.collections.v1";

App.storage.read = () => {
  try {
    return JSON.parse(localStorage.getItem(App.storage.key)) || [];
  } catch {
    return [];
  }
};

App.storage.write = (collections) => {
  try {
    localStorage.setItem(App.storage.key, JSON.stringify(collections));
    return { ok: true };
  } catch {
    return { ok: false, message: "Změnu se nepodařilo uložit." };
  }
};

App.storage.validateName = (name, collections, collectionId = "") => {
  if (!name || name.length > App.config.collectionNameMaxLen) return `Název musí mít 1 až ${App.config.collectionNameMaxLen} znaků.`;

  const duplicate = collections.some((collection) => collection.id !== collectionId && collection.name.toLocaleLowerCase("cs") === name.toLocaleLowerCase("cs"));
  if (duplicate) return "Kolekce s tímto názvem už existuje.";

  return "";
};

App.storage.create = (value) => {
  const name = value.trim();
  const collections = App.storage.read();
  const error = App.storage.validateName(name, collections);
  if (error) return { ok: false, message: error };

  const collection = { id: crypto.randomUUID(), name, images: [] };
  collections.push(collection);
  return { ...App.storage.write(collections), id: collection.id };
};

App.storage.addImage = (collectionId, image) => {
  const collections = App.storage.read();
  const collection = collections.find((entry) => entry.id === collectionId);

  if (!collection) return { ok: false, message: "Vyberte kolekci." };
  if (collection.images.some((entry) => entry.id === image.id)) return { ok: false, message: "Fotografie už v kolekci je." };

  collection.images.push(image);
  return App.storage.write(collections);
};

App.storage.removeImage = (collectionId, imageId) => {
  const collections = App.storage.read();
  const collection = collections.find((entry) => entry.id === collectionId);
  collection.images = collection.images.filter((image) => image.id !== imageId);
  return App.storage.write(collections);
};

App.storage.rename = (collectionId, value) => {
  const name = value.trim();
  const collections = App.storage.read();
  const error = App.storage.validateName(name, collections, collectionId);
  if (error) return { ok: false, message: error };

  collections.find((entry) => entry.id === collectionId).name = name;
  return App.storage.write(collections);
};

App.storage.remove = (collectionId) => App.storage.write(App.storage.read().filter((collection) => collection.id !== collectionId));

App.storage.updateImage = (collectionId, imageId, changes) => {
  const collections = App.storage.read();
  const collection = collections.find((entry) => entry.id === collectionId);
  Object.assign(collection.images.find((entry) => entry.id === imageId), changes);
  return App.storage.write(collections);
};

App.storage.saveQuizResult = (collectionId, result) => {
  const collections = App.storage.read();
  const collection = collections.find((entry) => entry.id === collectionId);
  const best = collection.results?.best;
  const isBest = !best || result.correct / result.total > best.correct / best.total;
  collection.results = { latest: result, best: isBest ? result : best };
  return App.storage.write(collections);
};
