export function rootUrl(path = "/"): string {
  const origin =
    process.env.NODE_ENV === "production"
      ? "https://greenlightquiz.com"
      : "http://localhost:3000";

  if (!path || path === "/") return origin;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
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
