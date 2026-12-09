import { getDb } from "@/server/db/client";
import { getGameView } from "@/server/services/game";
import { handle } from "@/server/http/handle";

export function GET() {
  return handle(() => getGameView(getDb()));
}
