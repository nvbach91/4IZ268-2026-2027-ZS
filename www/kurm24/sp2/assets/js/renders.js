import { game } from "./game.js";
import { API_IMAGE_URL } from "./api_calls.js";
import { screenshot } from "./elements.js";

export const renderScreenshot = () => {
    const screenshotPath = game.backdrops[game.backdropIndex].file_path;
    screenshot.attr('src', API_IMAGE_URL + screenshotPath);
};