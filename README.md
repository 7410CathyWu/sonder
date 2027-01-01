# Sonder

Artist stories and performances, with photographic transitions and personal viewing progress.

What happens if the next photograph takes a second to load, and the reader has already moved on?

[Open Sonder in English](https://sonder-fhs6.onrender.com/?portfolio=en)

## Gallery and viewing history

```mermaid
flowchart TD
  A[Select photo] --> B[Decode next image]
  B -->|Ready| C[Reveal new image]
  B -->|Cancelled or failed| D[Keep current image]
  E[Choose episode] --> F[Watch progress]
  F --> G[Guest storage key]
  F --> H[Reader storage key]
```

The gallery and watch history are independent. The host supplies images and episode identifiers. The public code handles transition timing, cancellation and storage keys.

## Follow a frame

[Photo motion](src/photo-motion.js) keeps the current print visible during decoding. A newer request can cancel a pending one. The first image develops from shadow into colour, while later images preserve brightness. Reduced motion skips the animated transition.

[Watch progress](src/watch-progress.js) separates guest and reader storage keys and remembers the most recent episode per group. The tests use an in-memory store and simulated image requests.

This selection excludes account services, recordings, photography and editorial material.

## Run the tests

Use Node.js 24 or later. The JavaScript tests require no package installation.

```sh
node --test test.mjs
```

## Scope

Selected production modules from Sonder, with independent tests written for this public edition. This repository does not contain the complete application or its development history.
