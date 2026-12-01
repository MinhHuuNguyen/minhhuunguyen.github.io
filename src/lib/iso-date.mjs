// Kept apart from seo.mjs so client code that only formats dates (format.mjs, used on the home page)
// does not pull the JSON-LD builders into its bundle. seo.mjs re-exports it.
/** "05/13/2022" (MM/DD/YYYY, the posts' format) or an ISO string -> "2022-05-13"; anything else -> null. */
export function toIsoDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  if (typeof value !== "string") return null;
  const us = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (us) return `${us[3]}-${us[1]}-${us[2]}`;
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null;
}
