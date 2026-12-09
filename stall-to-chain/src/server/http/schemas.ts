import z from "zod";

export const productActionSchema = z.object({
  storeId: z.int().positive(),
  productId: z.int().positive(),
  qty: z.int().positive().max(10_000),
});

export const withdrawalSchema = z.object({
  amount: z.int().positive(),
});

export const daysSchema = z.object({
  count: z.int().min(1).max(60).default(1),
});

const ruleBase = {
  storeId: z.int().positive(),
  productId: z.int().positive(),
  threshold: z.int().min(0).max(1_000),
};

export const ruleSchema = z.discriminatedUnion('mode', [
  z.object({ ...ruleBase, mode: z.literal('fixed'), qty: z.int().positive().max(1_000) }),
  z.object({ ...ruleBase, mode: z.literal('forecast'), coverDays: z.int().min(1).max(30) }),
]);

export const ruleUpdateSchema = z.object({ enabled: z.boolean() });

export const idSchema = z.coerce.number().int().positive();

const optionalId = z.coerce.number().int().positive().optional();
const optionalDay = z.coerce.number().int().min(1).optional();

export const operationsQuerySchema = z.object({
  storeId: optionalId,
  productId: optionalId,
  type: z.enum(['purchase', 'sale', 'rent', 'expansion', 'withdrawal']).optional(),
  source: z.enum(['manual', 'auto', 'simulation']).optional(),
  q: z.string().trim().max(50).optional(),
  fromDay: optionalDay,
  toDay: optionalDay,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(200).default(50),
});

export const reportQuerySchema = z.object({
  fromDay: optionalDay,
  toDay: optionalDay,
});

export function searchParams(req: Request) {
  return Object.fromEntries(new URL(req.url).searchParams);
}