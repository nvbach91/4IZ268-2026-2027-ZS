"use strict";

App.baseApiUrl = "https://images-api.nasa.gov";

App.getImageUrl = (value) => new URL(value).href;
App.getMetadataText = (value) => typeof value === "string" ? value.trim() : "";

App.normalizeImage = (item) => {
  if (!Array.isArray(item?.data)) return null;

  const data = item.data.find((entry) => entry?.media_type === "image");
  if (!data || !App.getMetadataText(data.nasa_id)) return null;

  const links = Array.isArray(item.links) ? item.links : [];
  const preview = links.find((link) => link?.rel === "preview" && link.render === "image");
  return {
    id: data.nasa_id.trim(),
    title: App.getMetadataText(data.title),
    thumbnail: App.getImageUrl(preview?.href),
    description: App.getMetadataText(data.description) || App.getMetadataText(data.description_508),
    date: App.getMetadataText(data.date_created),
    credit: App.getMetadataText(data.photographer) || App.getMetadataText(data.secondary_creator) || App.getMetadataText(data.center),
  };
};

App.fetchImages = (search) => {
  const data = { q: search.q, media_type: "image", page: search.page, page_size: 12 };
  if (search.yearStart) data.year_start = search.yearStart;
  if (search.yearEnd) data.year_end = search.yearEnd;
  return $.ajax({
    url: `${App.baseApiUrl}/search`,
    data,
    dataType: "json",
    timeout: 20000,
  });
};

App.normalizeSearchResponse = (response) => {
  const collection = response?.collection;
  if (!Array.isArray(collection?.items)) throw new Error("Invalid NASA response");

  const totalHits = collection.metadata?.total_hits;
  const links = Array.isArray(collection.links) ? collection.links : [];
  return {
    images: collection.items.map(App.normalizeImage).filter(Boolean),
    total: Number.isSafeInteger(totalHits) && totalHits >= 0 ? totalHits : null,
    hasNext: links.some((link) => link?.rel === "next"),
  };
};
