import { getDb } from '@/server/db/client';
import { handle } from '@/server/http/handle';
import { resetGame } from '@/server/services/game';

export function POST() {
  return handle(() => resetGame(getDb()));
}