import type { Context } from 'hono'
import type { z } from 'zod'

export async function parseJsonBody<T extends z.ZodType>(
  c: Context,
  schema: T,
): Promise<{ data: z.infer<T> } | { error: Response }> {
  let body: unknown

  try {
    body = await c.req.json()
  } catch {
    return { error: c.json({ message: 'Invalid JSON body' }, 400) }
  }

  const result = schema.safeParse(body)

  if (!result.success) {
    const message = result.error.errors[0]?.message ?? 'Invalid request body'
    return { error: c.json({ message }, 400) }
  }

  return { data: result.data }
}
