import { getDb } from '@/server/db/client';
import { handle } from '@/server/http/handle';
import { productActionSchema } from '@/server/http/schemas';
import { sellProduct } from '@/server/services/operations';

export function POST(req: Request) {
  return handle(async () => sellProduct(getDb(), productActionSchema.parse(await req.json())));
}