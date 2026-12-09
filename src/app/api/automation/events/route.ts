import { getDb } from '@/server/db/client';
import { listAutomationEvents } from '@/server/db/repo';
import { handle } from '@/server/http/handle';

export function GET() {
  return handle(() => listAutomationEvents(getDb()));
}