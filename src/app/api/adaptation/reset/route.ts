import { getDb } from '@/server/db/client';
import { handle } from '@/server/http/handle';
import { resetAdaptation } from '@/server/services/adaptation';

export function POST() {
  return handle(() => resetAdaptation(getDb()));
}