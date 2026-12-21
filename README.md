# rts-platform-sdk

A small, framework-neutral package for building a shell (host) that embeds independently deployed apps, and for building those apps. It holds what both sides must agree on; it contains no company, realm or URL settings.

## Contract (`@devdenvino/rts-platform-sdk`)

An app exposes `./mount` (`Mount`) from its Module Federation build. The host calls it with a `MountContext`:

- `auth` (`HostAuth`): the host's single sign-in session, read at call time, so the app needs no second sign-in.
- `history` and `basepath`: the host's router history and the path the app lives under.
- `navigate`: go anywhere in the host, including to another app.
- `setNav`: show the app's menu in the host's navigation.

`mount` returns an `Unmount` function. `CONTRACT_VERSION` tells a host which shape an app implements.

Also in the package: `useAuth` with `HostAuthProvider` (embedded) and `OidcAuthProvider` (standalone sign-in), `getAppConfig`, and `createApiClient` (bearer token, one refresh-and-retry on 401). Planned: telemetry helpers.

## Component registry

`registry/` holds shadcn components that apps copy in instead of importing a shared library. `pnpm registry:build` regenerates `registry.json` from the source folder and writes static JSON to `public/r/` (serve it from any web server; nothing needs publishing).

In an app's `components.json`:

```json
{ "registries": { "@rts": "https://<your-host>/r/{name}.json" } }
```

Then `npx shadcn add @rts/sidebar` copies the component and what it needs; `npx shadcn add @rts/button --diff` shows how the local copy differs from the registry.

## Rules for this package

It is published publicly. Keep company names, internal URLs, realm and client IDs and business logic out; settings come from the consuming app or host.
