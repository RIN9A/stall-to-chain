import { getDb } from '@/server/db/client';
import { listOperations } from '@/server/db/repo';
import { handle } from '@/server/http/handle';
import { operationsQuerySchema, searchParams } from '@/server/http/schemas';

export function GET(req: Request) {
  return handle(() => {
    const { page, pageSize, ...filters } = operationsQuerySchema.parse(searchParams(req));
    const result = listOperations(getDb(), filters, pageSize, (page - 1) * pageSize);
    return { ...result, page, pageSize };
  });
}