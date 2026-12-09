import { getDb } from '@/server/db/client';
import { handle } from '@/server/http/handle';
import { expand } from '@/server/services/progression';

export function POST() {
  return handle(() => expand(getDb()));
}