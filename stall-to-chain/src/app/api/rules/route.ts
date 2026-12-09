import { getDb } from '@/server/db/client';
import { listRules } from '@/server/db/repo';
import { handle } from '@/server/http/handle';
import { ruleSchema } from '@/server/http/schemas';
import { createRule } from '@/server/services/automation';

export function GET() {
  return handle(() => listRules(getDb()));
}

export function POST(req: Request) {
  return handle(async () => createRule(getDb(), ruleSchema.parse(await req.json())));
}