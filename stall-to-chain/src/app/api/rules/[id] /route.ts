import { getDb } from '@/server/db/client';
import { handle } from '@/server/http/handle';
import { idSchema, ruleUpdateSchema } from '@/server/http/schemas';
import { setRuleEnabled } from '@/server/services/automation';

export function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const id = idSchema.parse((await params).id);
    const { enabled } = ruleUpdateSchema.parse(await req.json());
    return setRuleEnabled(getDb(), id, enabled);
  });
}