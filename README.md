# Mechanical Deployables

https://trungdq88.github.io/mechanical-deployables-treejs/

Self-assembling structures for three.js. Every machine rises out of the ground part by
part — telescoping, screwing, hinging — retracts back to bare ground, and collapses
under gravity when destroyed. Models are single ES modules written against a small
contract: they take the host's `THREE` by injection, run on any three.js version, and
carry their parts, clips and sounds as inspectable data.

## Demo

Serve this folder with any static server and open `index.html`:

```
python3 -m http.server 8000
```

Eleven models, shown one at a time — pick a model from the switcher, then deploy / retract / destroy. Sound is on by default (after the first click, per browser autoplay rules); the mute toggle sits beside the action buttons.

## Layout

- `index.html` — the interactive gallery
- `mechanical-deployment-animation.md` — the spec a model file is authored against,
  including the full contract for writing a new model with nothing but this document
- `lib/` — the runtime: contract + clip player, geometry/material stock, wreck
  generator, audits, sound samples
- `lib/models/` — the example models

The page validates every model against the contract and runs all four audits (`lib/contract.js`, `lib/audit.js`) when a model is first shown — the verdict sits in the dock, details in the console. Assembled from `src/deployables/` by `tools/pack_github.sh`.
