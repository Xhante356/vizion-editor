export { cn } from './cn';
export {
  deepMerge,
  setByPath,
  expandDotMap,
  flattenDotMap,
  diffMap,
} from './deep-merge';

// Image search providers
export {
  searchUnsplash,
  normalizeUnsplashPhoto,
  triggerUnsplashDownload,
  buildUnsplashAttribution,
  type UnsplashSearchOptions,
  type UnsplashApiResponse,
  type UnsplashPhotoRaw,
} from './unsplash';

export {
  searchPexels,
  getCuratedPhotos,
  normalizePexelsPhoto,
  buildPexelsAttribution,
  getBestPexelsUrl,
  type PexelsSearchOptions,
  type PexelsApiResponse,
  type PexelsPhotoRaw,
} from './pexels';

// DOM selector utilities
export {
  generateUniqueSelector,
  generateContentKey,
  findBySelector,
  type SelectorOptions,
} from './selector';
