"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { ActionResult, handleActionError, ok } from "@/lib/action-result";
import { requireUserAction } from "@/lib/auth";
import { PERIOD_COOKIE_NAME } from "@/lib/period-cookie";

const periodPrefSchema = z.object({
  period: z.enum(["all", "year", "month", "custom"]),
  year: z.string().optional(),
  month: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export async function savePeriodPreferenceAction(
  input: unknown
): Promise<ActionResult<void>> {
  try {
    await requireUserAction();
    const parsed = periodPrefSchema.parse(input);

    const cookieStore = await cookies();
    cookieStore.set(PERIOD_COOKIE_NAME, JSON.stringify(parsed), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });

    revalidatePath("/dashboard");
    revalidatePath("/transactions");
    revalidatePath("/gym");
    revalidatePath("/vacation");
    revalidatePath("/health");
    revalidatePath("/date");
    revalidatePath("/settings");

    return ok(undefined, "Reporting period preference saved.");
  } catch (error) {
    return handleActionError(error);
  }
}
