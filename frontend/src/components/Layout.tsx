import { useSync, useUser } from "../user/UserContext";
import { AppShell } from "../shell/AppShell";
import { SetupPage } from "../setup/SetupPage";
import { firstSyncEnded } from "../setup/setupState";

/**
 * The setup page until the first Sync ends (signed out, no Chess.com account
 * linked, or the first Sync running); the shell around every page after.
 */
export default function Layout() {
  const { state } = useUser();
  return state.status === "linked" ? <Linked /> : <SetupPage />;
}

function Linked() {
  const { syncStatus, syncError } = useSync();
  if (syncStatus && firstSyncEnded(syncStatus)) return <AppShell />;
  // Until the Sync state first arrives, which takes a moment: neither the
  // setup page nor the shell, so a returning User doesn't see setup flash
  if (!syncStatus && !syncError) return null;
  return <SetupPage />;
}
