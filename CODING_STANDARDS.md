# Coding Standards

Judgement calls for review. Formatting, import order and the like belong to the linters, not here.

1. **A comment says _why_, or states a contract the signature can't.** A contract is units, what null or an empty value means, ordering, or errors. Anything a type or a name can carry goes there instead, and a glossary term is named, not re-explained. Any other comment, docstring or JSDoc included, restates the code: it goes stale and adds noise, and one cleanup removed about 250 of them. ruff rejects commented-out code and TODO markers; "why vs what" stays a review call.
2. **A glossary term is never reused for something else.** Each term in `GLOSSARY.md` means one thing; a review once caught "depth" used for cell colour intensity, which collides with Miss Depth.
3. **The Recall Gap aggregator stays pure: no I/O.** `backend/recall_gaps.py` is tested with plain data and no fakes, which stops working the moment it reads a file, the cache or the network.
4. **A change to the shape of what the API returns updates the API contract test and the frontend's `Backend` types in the same PR.** The frontend relies on that shape, and the contract test (`test_the_recall_view_is_served_as_the_pipeline_returns_it` in `backend/tests/test_main.py`) is what catches it drifting. The types in `frontend/src/backend/backend.ts` describe it to the frontend, and nothing checks them against a real response.

## TypeScript and React

oxlint (`frontend/.oxlintrc.json`) and `tsc` enforce the mechanical rules: no `any`, no `!`, `import type`, `type` over `interface`, the rules of hooks, no `?.` inside `expect(...)`. These are the calls they can't make.

5. **`satisfies` before `as`.** A cast is a last resort, and it carries a comment saying why it holds. `satisfies` checks a value against a type, whereas `as` silences the checker, and the cast stays wrong when the code around it changes.
6. **Make illegal states unrepresentable.** Use a union on a status field, not optional fields that "shouldn't" be set together, as `RecallGapStatus` and `ShownSession` do. The same goes for props that exclude each other. A state the type can't hold needs no runtime check and no test.
7. **`unknown` at every boundary.** Anything from fetch, storage or `JSON.parse` is `unknown` (ts-reset makes it so) and is narrowed before use (`src/json.ts`). The one exception is the backend's own API responses, which `backendJson` casts because the contract test pins their shape (rule 4). A wrong guess about outside data otherwise surfaces far from where it came in.
8. **Annotate at seams, infer inside.** Exported functions, `Backend` and props get written types; locals don't. Seam types are the contract a reader and a refactor rely on, and annotated locals only repeat what the compiler knows.
9. **Derive types instead of restating them.** Use `ComponentProps<typeof X>`, `RecallGap["status"]` or `Awaited<ReturnType<…>>`. A restated type drifts from its source without an error.
10. **A component is a plain function taking its `XProps`, not a `React.FC`.** Children are `React.ReactNode`. `FC` adds nothing but a second way to write the same thing.
11. **Context is `createContext<T | null>(null)` with a hook that throws outside its provider**, as `useAuth` does. A made-up default value hides a missing provider until something reads it.
12. **Derived values are computed, not stored in `useState`.** A second copy of state has to be kept in sync by hand, and it eventually isn't.
