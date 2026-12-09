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
