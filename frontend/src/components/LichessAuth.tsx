type LichessAuthProps = {
  /** A sign-in is under way, or the browser is leaving for Lichess. */
  connecting: boolean;
  onConnect: () => void;
};

function LichessAuth({ connecting, onConnect }: LichessAuthProps) {
  return (
    <button onClick={onConnect} disabled={connecting}>
      {connecting ? "Connecting..." : "Connect with Lichess"}
    </button>
  );
}

export default LichessAuth;
