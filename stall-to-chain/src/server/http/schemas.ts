import z from "zod";

export const productActionSchema = z.object({
  storeId: z.int().positive(),
  productId: z.int().positive(),
  qty: z.int().positive().max(10_000),
});

export const withdrawalSchema = z.object({
  amount: z.int().positive(),
});
