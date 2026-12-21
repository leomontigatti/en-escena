# Research

The sources the `research` agent prefers for this stack.

- **Pinned versions**: `package.json` and `pnpm-lock.yaml`; the Node version is `.nvmrc`.
- **Sources**: the npm registry's JSON (`https://registry.npmjs.org/<package>`), the library's
  own repo (raw GitHub files, where a docs site's Markdown usually lives), MDN for the web
  platform, and the spec. ARCA's own regulations for anything fiscal
  ([docs/research/](../research/) holds what was already read).
- **Capturing what was found**: the agent reports back as text and leaves git and the tracker
  alone, so the session that spawned it posts the findings where the question was asked (the
  issue, or the thread). Only when they are a durable primary source worth keeping does the
  brief name a `docs/research/<kebab-name>.md` path, committed on the session's own branch.
