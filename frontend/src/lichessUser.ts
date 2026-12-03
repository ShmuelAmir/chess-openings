/** Only the fields the app reads; Lichess sends more. */
export type LichessUser = {
  id: string;
  username: string;
};
