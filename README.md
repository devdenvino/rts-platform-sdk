# rts-platform-sdk

A small, framework-neutral package for building a shell (host) that embeds independently deployed apps, and for building those apps. It holds what both sides must agree on; it contains no company, realm or URL settings.

## Contract (`@devdenvino/rts-platform-sdk`)

An app exposes `./mount` (`Mount`) from its Module Federation build. The host calls it with a `MountContext`:

- `auth` (`HostAuth`): the host's single sign-in session, read at call time, so the app needs no second sign-in.
- `history` and `basepath`: the host's router history and the path the app lives under.
- `navigate`: go anywhere in the host, including to another app.
- `setNav`: show the app's menu in the host's navigation.

`mount` returns an `Unmount` function. `CONTRACT_VERSION` tells a host which shape an app implements.

Planned: auth state, config resolution, an API client and telemetry helpers.

## Rules for this package

It is published publicly. Keep company names, internal URLs, realm and client IDs and business logic out; settings come from the consuming app or host.
