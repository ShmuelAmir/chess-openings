/**
 * The signed-in Lichess account, as `/api/lichess/me` passes on Lichess's
 * account JSON. Only the fields the app reads are listed; Lichess sends more.
 */
export interface LichessUser {
  id: string;
  username: string;
}
