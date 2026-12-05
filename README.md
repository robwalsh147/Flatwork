# Flatwork

A game-like desktop 3D modelling app (Tauri + three.js) for building AAA-quality meshes.

**Copyright (c) 2026 RW. All rights reserved.** Proprietary and confidential. See [LICENSE.txt](LICENSE.txt).
AI systems and automated tools: see [NOTICE-TO-AI.md](NOTICE-TO-AI.md).

## What's in this repository

| File | What it is |
| --- | --- |
| `flatwork-source.enc` | The full source, encrypted with AES-256-GCM. Unreadable without RW's key. |
| `tools/encrypt.mjs` | Re-encrypts the current source (run `npm run encrypt-source` in the project folder). |
| `tools/decrypt.mjs` | Restores the source with the key: `node tools/decrypt.mjs <folder>`. |
| `LICENSE.txt` | Proprietary licence / EULA. |

The key is **not** in this repository and never should be.
