// ts-reset makes `res.json()`, `JSON.parse` and `localStorage` reads return
// `unknown` instead of `any`, so data from outside the app is narrowed before
// use (CODING_STANDARDS.md, "unknown at every boundary").
import "@total-typescript/ts-reset";
