// Constants shared between the server upload helpers and the
// browser forms, so both sides agree. Keep this file free of any
// server only imports so client components can use it.

export const ALLOWED_PHOTO_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_PHOTOS = 5;
export const DESCRIPTION_MAX_LENGTH = 1000;
