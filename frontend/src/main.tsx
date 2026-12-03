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
    .then(({ createSampleAccount }) => start(createSampleAccount().userDeps))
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
