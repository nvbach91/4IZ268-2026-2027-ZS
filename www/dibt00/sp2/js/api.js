"use strict";

App.normalizeImage = (item) => {
  const data = item.data[0];
  const preview = item.links?.find((link) => link.rel === "preview");
  return {
    id: data.nasa_id,
    title: data.title || "",
    thumbnail: preview?.href || "",
    description: data.description || "",
    date: data.date_created || "",
    credit: data.photographer || data.secondary_creator || data.center || "",
  };
};

App.fetchImages = (search) => {
  const data = { q: search.q, media_type: "image", page: search.page, page_size: App.config.pageSize };
  if (search.yearStart) data.year_start = search.yearStart;
  if (search.yearEnd) data.year_end = search.yearEnd;
  return $.ajax({
    url: `${App.config.baseApiUrl}/search`,
    data,
    dataType: "json",
    timeout: 20000,
  });
};

App.normalizeSearchResponse = (response) => {
  const images = response.collection.items.map(App.normalizeImage);
  const titles = images.map((image) => image.title.toLocaleLowerCase("cs"));
  return {
    images: images.filter((image, index) => !image.title || titles.indexOf(titles[index]) === index),
    total: response.collection.metadata.total_hits,
  };
};
