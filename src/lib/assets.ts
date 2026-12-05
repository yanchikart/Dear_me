// Keep uploaded data URLs and external images intact, including stored wishes.
export function assetUrl(path: string) {
  return path.startsWith('/images/') ? import.meta.env.BASE_URL + path.slice(1) : path;
}
