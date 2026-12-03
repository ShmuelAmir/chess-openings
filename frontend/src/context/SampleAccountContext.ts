import { createContext, useContext } from "react";
// `import type` only: the sample account itself stays out of other builds
import type { SampleAccount } from "../sample/sampleAccount";

/**
 * Set only in the sample mode (`npm run dev:sample`), where the app is signed
 * in as it and talks to its in-memory backend.
 */
export const SampleAccountContext = createContext<SampleAccount | null>(null);

export const useSampleAccount = (): SampleAccount | null =>
  useContext(SampleAccountContext);
