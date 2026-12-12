# Greenlight Quiz Mobile

This app builds a static Next.js site into `out/`, which Capacitor packages for iOS and Android.

## Requirements

- Node.js 24 or newer
- pnpm 12
- Xcode for iOS builds
- Android Studio for Android builds

## Development

```bash
pnpm install
pnpm dev
```

## Native platforms

Add each native platform once:

```bash
pnpm exec cap add ios
pnpm exec cap add android
```

After changing the web app, rebuild and sync its assets:

```bash
pnpm build
pnpm exec cap sync
```

Open the native projects with `pnpm exec cap open ios` or `pnpm exec cap open android`.

The app identifier is configured in `capacitor.config.ts`. Next.js features that require a running server cannot be included in this local static bundle; dynamic routes must be generated at build time or implemented with client-side data fetching.
