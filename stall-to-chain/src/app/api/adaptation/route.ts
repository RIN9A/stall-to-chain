import { getDb } from '@/server/db/client';
import { handle } from '@/server/http/handle';
import { getAdaptation } from '@/server/services/adaptation';

export function GET() {
  return handle(() => getAdaptation(getDb()));
}