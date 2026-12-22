"use strict";

App.storage = {};
App.storage.key = "spacegallery.collections.v1";

App.storage.read = () => {
  try {
    const raw = localStorage.getItem(App.storage.key);
    const collections = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(collections)) throw new Error("Invalid collections");
    return { ok: true, collections, message: "" };
  } catch {
    return {
      ok: false,
      storageError: true,
      collections: [],
      message: "Kolekce se nepodařilo načíst z úložiště.",
    };
  }
};

App.storage.write = (collections) => {
  try {
    localStorage.setItem(App.storage.key, JSON.stringify(collections));
    return { ok: true };
  } catch {
    return {
      ok: false,
      storageError: true,
      message: "Změna nebyla uložena. Zkontrolujte úložiště prohlížeče.",
    };
  }
};

App.storage.create = (value) => {
  const name = value.trim();
  if (!name || name.length > App.validation.CollectionNameMaxLen) return { ok: false, message: `Zadejte název kolekce o délce 1 až ${App.validation.CollectionNameMaxLen} znaků.` };

  const stored = App.storage.read();
  if (!stored.ok) return stored;

  const collections = stored.collections;
  const duplicate = collections.some((collection) => collection.name.toLocaleLowerCase("cs") === name.toLocaleLowerCase("cs"));
  if (duplicate) return { ok: false, message: "Kolekce s tímto názvem již existuje." };

  const collection = { id: crypto.randomUUID(), name, images: [] };
  collections.push(collection);
  const result = App.storage.write(collections);
  return { ...result, id: collection.id };
};

App.storage.addImage = (collectionId, image) => {
  const stored = App.storage.read();
  if (!stored.ok) return stored;

  const collection = stored.collections.find((entry) => entry.id === collectionId);
  if (!collection) return { ok: false, message: "Nejprve vyberte existující kolekci." };

  if (collection.images.some((entry) => entry.id === image.id)) return { ok: false, message: "Tato fotografie už v kolekci je." };

  collection.images.push(image);
  return App.storage.write(stored.collections);
};

App.storage.removeImage = (collectionId, imageId) => {
  const stored = App.storage.read();
  if (!stored.ok) return stored;

  const collection = stored.collections.find((entry) => entry.id === collectionId);
  if (!collection) return { ok: false, message: "Kolekce již neexistuje." };

  collection.images = collection.images.filter((image) => image.id !== imageId);
  return App.storage.write(stored.collections);
};
