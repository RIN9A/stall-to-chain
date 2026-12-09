import { getDb } from '@/server/db/client';
import { handle } from '@/server/http/handle';
import { reportQuerySchema, searchParams } from '@/server/http/schemas';
import { getReport } from '@/server/services/reports';

export function GET(req: Request) {
  return handle(() => getReport(getDb(), reportQuerySchema.parse(searchParams(req))));
}