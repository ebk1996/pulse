# Pulse — Modular NOVA Workspace

Pulse is a modular NOVA project represented by several source snapshots. The current repository contains component archives for bootstrapping, DOM/frame behavior, editor engine, plugin hosting, workspace daemon, Forge LLM integration, and documentation.

## Current status

- Source snapshots: multiple ZIP archives in this repository.
- Monorepo/package status: not yet verified as one installable workspace.
- Build and release status: no single reproducible production build or versioned release is asserted here.
- NOVA relationship: standalone project with intended integration points across the NOVA developer ecosystem.

## Archive map

| Area | Archive |
|---|---|
| Boot | pulse-boot.zip |
| Documentation | pulse-docs.zip, pulse-editor-docs.zip |
| DOM | pulse-dom.zip |
| Editor engine | pulse-editor-engine.zip |
| Plugin host | pulse-editor-plugin-host.zip |
| Workspace daemon | pulse-editor-workspace-daemon.zip |
| Forge / LLM | pulse-forge-llm.zip |
| Frame | pulse-frame.zip |

## Archive review workflow

The **Inspect and package source archive** workflow validates each ZIP, rejects absolute paths and parent-directory traversal, extracts snapshots into a temporary inspection directory, uploads a review artifact with a complete member inventory, and does not execute archive contents.

Use the artifact to identify duplicate versions, actual language/package boundaries, dependency relationships, entry points, licenses, and build instructions. Do not assume similarly named Forge LLM archives are different versions until their contents and hashes are compared.

## Recommended integration sequence

1. Inspect all snapshots and select the canonical version of each component.
2. Establish a workspace/package manager and explicit dependency graph.
3. Define stable contracts between the editor engine, plugin host, workspace daemon, frame/DOM layer, and Forge integration.
4. Add unit, contract, and integration tests for each package.
5. Add a reproducible workspace build and a minimal supported example.
6. Document permissions, plugin isolation, process lifecycle, local model configuration, and network boundaries.
7. Publish versioned packages and checksummed release artifacts only after CI passes.

## Security

Treat plugins and generated code as untrusted. Use explicit capability grants, isolate plugin execution, validate IPC/API messages, avoid embedding credentials in browser bundles, and document which services are local versus remote. Never commit API keys, model credentials, or workspace secrets.

## Related NOVA links

- [NOVA Fleet](https://fleet.novacode.win/)
- [NOVA Systems catalog](https://fleet.novacode.win/systems/)
- [Pulse repository](https://github.com/ebk1996/pulse)
- [NOVA resource library](https://github.com/ebk1996/stackBlitz)
