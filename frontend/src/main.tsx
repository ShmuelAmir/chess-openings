import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { router } from "./router";
import {
  createHttpBackend,
  createHttpLichessBackend,
  createHttpSignIn,
} from "./backend/httpBackend";
import { createUser, type UserDeps } from "./user/user";
import { UserContext } from "./user/UserContext";
import { errorMessage } from "./errorMessage";
// The global CSS (ADR-0005): the font faces, for only the weights the type
// scale uses, then the tokens and the reset. index.css stays until every
// screen is rebuilt with CSS Modules.
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "./tokens.css";
import "./reset.css";
import "./index.css";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("index.html has no #root element");
const root = ReactDOM.createRoot(rootElement);

function start(deps: UserDeps) {
  const user = createUser(deps);
  // Once, at startup: the Lichess callback lands here with its code
  if (user.completeSignIn(window.location.search)) {
    void router.navigate({ to: "/", search: {}, replace: true });
  }
  root.render(
    <React.StrictMode>
      <UserContext.Provider value={user}>
        <RouterProvider router={router} />
      </UserContext.Provider>
    </React.StrictMode>,
  );
}

// Only the sample mode loads the sample account; every other build drops
// this import, so the sample data never reaches the production bundle
if (import.meta.env.MODE === "sample") {
  import("./sample/sampleAccount")
    .then(({ createSampleAccount, sampleStateFrom }) =>
      start(
        createSampleAccount({ state: sampleStateFrom(window.location.search) })
          .userDeps,
      ),
    )
    // Otherwise a chunk that fails to load leaves a blank page
    .catch((err: unknown) => {
      console.error(err);
      root.render(
        <div className="error">
          Couldn't load the sample account: {errorMessage(err)}
        </div>,
      );
    });
} else {
  start({
    storage: localStorage,
    sessionStorage,
    signIn: createHttpSignIn(),
    lichessBackend: (lichessToken) =>
      createHttpLichessBackend({ lichessToken }),
    backend: createHttpBackend,
  });
}
