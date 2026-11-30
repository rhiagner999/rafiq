# Rafiq Next.js source

The live GitHub Pages site is the static export at the repository root. This folder contains its editable Next.js source.

## Build

Requires Node.js 20 or newer.

```sh
cd next-source
npm ci
mkdir -p public
cp -R ../assets ../data public/
cp ../manifest.webmanifest ../OneSignalSDKWorker.js ../icon-192.png ../icon-512.png ../icon-maskable-512.png ../apple-touch-icon.png ../rafiq.apk public/
npm run build
```

The generated site is in `out/`. Preview it before replacing the root export. Copy new `_next` assets before replacing root HTML. Keep existing assets, data, CNAME, `.nojekyll`, association files and the application download.

## Structure

- `app/`: static entry point, metadata and styles.
- `components/`: authentication, navigation, study sessions and views.
- `lib/`: question data, sync, study logic, search and profile tools.

Firebase and Bebo use the existing services. Firebase client configuration is not an admin credential. Do not add private keys, service credentials or signing files to this repository.

## Rollback

Branch `backup-pre-nextjs` preserves the previous site. Restore its root `index.html` to return to that version. Do not delete the branch while validating this migration.

## Validation limits

The migration has been checked in a desktop browser and a mobile-sized browser viewport. Real-phone scrolling, installed Android application behavior, multiplayer matches with a second person, microphone recording, profile saves and admin mutations still need separate checks. The preview Bebo chat is restricted by the production service's origin policy.
