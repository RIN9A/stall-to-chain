import { getDb } from "@/server/db/client";

export function GET() {
  const state = getDb().prepare('SELECT day, stage, cash, owner_cash FROM game_state').get();
  return Response.json({ status: 'ok', state});
}
