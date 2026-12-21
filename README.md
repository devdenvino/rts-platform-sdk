# rts-platform-sdk

What the hub and the apps it hosts share. Today: the `mount` contract types (`@devdenvino/rts-platform-sdk`).

An app exposes `./mount` (`Mount`) from its Module Federation build. The hub calls it with a `MountContext`: the hub's session (`HubAuth`), its router history, a way to navigate, and `setNav` to put the app's menu in the hub sidebar.

Planned: auth state, config resolution, API client, telemetry (see the platform plan, step 6).

Keep company names, internal URLs and realm or client IDs out of this package: it is published publicly.
