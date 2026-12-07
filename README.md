# 2IC80 Group 19

## Part 1
---
## Part 2 — Supply-chain attack via a poisoned npm dependency (`target_2/`)

This part demonstrates a software supply-chain attack: a victim web app pulls in
a malicious version of an npm package it never explicitly asked for, and the
attacker's code runs inside the app on every database query.

### Components

Everything runs in Docker on one lab network (`10.10.1.0/24`), defined in
`target_2/docker-compose.yml`:

| Service    | IP           | Role |
|------------|--------------|------|
| `app`      | `10.10.1.10` | Victim: Node.js + Express + `mysql2`, installs its dependencies at container startup and serves on `:3000` |
| `db`       | `10.10.1.20` | MySQL database |
| `registry` | `10.10.1.30` | **Verdaccio** — our own local npm registry (`:4873`) |

### How the local registry works

The trick is that we run our **own npm server** (Verdaccio) and point the victim
at it instead of the public registry. Verdaccio is configured
(`target_2/verdaccio/config.yaml`) to behave in two different ways depending on
the package:

- For **every normal package** (`express`, `mysql2`, …) it acts as a transparent
  **proxy/cache in front of the real npm registry** (`registry.npmjs.org`) — the
  victim gets the genuine, unmodified packages, so the app builds and runs as
  expected.
- For the **one package we have "gone rogue" on**  `sql-escaper`  it is
  **authoritative**: it has no upstream proxy, so it never falls through to real
  npm. Verdaccio serves *only* the copy **we** publish to it.

| Package                       | Served from                         |
|-------------------------------|-------------------------------------|
| `sql-escaper`                 | our local storage (poisoned copy)   |
| everything else               | proxied from real npm (genuine)     |

The victim trusts this registry because `target_2/app/.npmrc` sets
`registry=http://registry:4873`. Dependency installation happens at container
**startup** (not at image-build time), so the `registry` hostname resolves over
the lab network. In the real world this "trust" corresponds to a misconfigured
`.npmrc`, a dependency-confusion trick, or a compromised internal mirror.

### Why `sql-escaper`

The app only declares `express` and `mysql2`. `sql-escaper` is a **transitive
dependency**: `mysql2@3.26.1` genuinely depends on it.

### The malicious package

`target_2/attack/sql-escaper/` is a byte-for-byte copy of the real package with
attacker code appended to `lib/index.js`. It wraps the exported functions so our
code runs first and then calls the original, leaving the app's behaviour
unchanged (stealth). The current payload is an observe-only proof of concept that
logs to the server console whenever the library is used; anything can replace it.


