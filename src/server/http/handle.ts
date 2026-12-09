import { z } from "zod";
import { DomainError } from "@/server/domain/errors";
import { connection } from "next/server";

export async function handle(action: () => unknown): Promise<Response> {
  await connection();
  try {
    return Response.json(await action());
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json(
        { error: "Тело запроса должно быть JSON" },
        { status: 400 },
      );
    }
    if (error instanceof z.ZodError) {
      return Response.json({ error: z.prettifyError(error) }, { status: 400 });
    }
    if (error instanceof DomainError) {
      return Response.json({ error: error.message }, { status: 422 });
    }
    console.error(error);
    return Response.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}
