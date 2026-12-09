import { getDb } from '@/server/db/client';
import { handle } from '@/server/http/handle';
import { reconcile } from '@/server/services/reports';

export function GET() {
  return handle(() => reconcile(getDb()));
}