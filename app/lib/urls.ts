export function rootUrl(path = "/"): string {
  if (!path || path === "/") return "/";
  return path.startsWith("/") ? path : `/${path}`;
}

export function resolveMarketingHref(href: string): string {
  if (
    !href ||
    href === "#" ||
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("mailto:")
  ) {
    return href;
  }
  return rootUrl(href);
}
