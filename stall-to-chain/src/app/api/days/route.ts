import { getDb } from '@/server/db/client';
import { handle } from '@/server/http/handle';
import { daysSchema } from '@/server/http/schemas';
import { simulateDays } from '@/server/services/day';

export function POST(req: Request) {
  return handle(async () => {
    const { count } = daysSchema.parse(await req.json());
    return simulateDays(getDb(), count);
  });
}