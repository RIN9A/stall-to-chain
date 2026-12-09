import { getDb } from '@/server/db/client';
import { handle } from '@/server/http/handle';
import { withdrawalSchema } from '@/server/http/schemas';
import { withdrawCash } from '@/server/services/operations';

export function POST(req: Request) {
  return handle(async () => {
    const { amount } = withdrawalSchema.parse(await req.json());
    return withdrawCash(getDb(), amount);
  });
}