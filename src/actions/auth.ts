"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { ActionResult, AppActionError, handleActionError, ok } from "@/lib/action-result";
import {
  clearSessionCookie,
  createSessionCookie,
  hashPassword,
  hashResetValue,
  requireUserAction,
  verifyPassword,
} from "@/lib/auth";
import { seedDefaultCategoriesForUser } from "@/lib/default-categories";
import { sendPasswordResetEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validations";

export async function signUpAction(
  input: unknown
): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const parsed = signUpSchema.parse(input);

    const existing = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: { id: true },
    });

    if (existing) {
      throw new AppActionError(
        "An account with this email already exists. Try signing in instead.",
        "CONFLICT"
      );
    }

    const passwordHash = await hashPassword(parsed.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        passwordHash,
        role: "USER",
      },
      select: { id: true, name: true, email: true, role: true },
    });

    await seedDefaultCategoriesForUser(user.id);

    await createSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: "USER",
    });

    return ok({ redirectTo: "/dashboard" }, "Account created successfully.");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function signInAction(
  input: unknown
): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const parsed = signInSchema.parse(input);

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: { id: true, name: true, email: true, passwordHash: true, role: true },
    });

    if (!user) {
      throw new AppActionError("Invalid email or password.", "UNAUTHORIZED");
    }

    if (!user.passwordHash) {
      throw new AppActionError(
        "This account uses Google Sign-In. Click 'Continue with Google' or reset your password to add one.",
        "UNAUTHORIZED"
      );
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      throw new AppActionError("Invalid email or password.", "UNAUTHORIZED");
    }

    await seedDefaultCategoriesForUser(user.id);

    await createSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: "USER",
    });

    return ok({ redirectTo: "/dashboard" }, "Welcome back!");
  } catch (error) {
    return handleActionError(error);
  }
}

export async function signOutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/");
}

export async function forgotPasswordAction(
  input: unknown
): Promise<
  ActionResult<{
    devPreviewUrl?: string;
    devCode?: string;
  }>
> {
  try {
    const parsed = forgotPasswordSchema.parse(input);

    const user = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      return ok(
        {},
        "If an account exists for that email, a reset link and 6-digit code have been sent."
      );
    }

    // Invalidate earlier active tokens for this user
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    const rawToken = crypto.randomBytes(32).toString("hex");
    const rawCode = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 20 * 60 * 1000); // 20 minutes

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        email: user.email,
        tokenHash: hashResetValue(rawToken),
        codeHash: hashResetValue(rawCode),
        expiresAt,
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetUrl = `${appUrl}/reset-password?email=${encodeURIComponent(
      user.email
    )}&token=${rawToken}`;

    const mailResult = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
      code: rawCode,
    });

    return ok(
      {
        devPreviewUrl: mailResult.devPreviewUrl,
        devCode: mailResult.devCode,
      },
      mailResult.delivered
        ? "Reset link and 6-digit code sent to your email."
        : "Dev preview generated (configure RESEND_API_KEY or SMTP in .env for live emails)."
    );
  } catch (error) {
    return handleActionError(error);
  }
}

export async function resetPasswordAction(
  input: unknown
): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const parsed = resetPasswordSchema.parse(input);
    const inputHash = hashResetValue(parsed.codeOrToken);
    const now = new Date();

    const resetRecord = await prisma.passwordResetToken.findFirst({
      where: {
        email: parsed.email,
        usedAt: null,
        expiresAt: { gt: now },
        OR: [{ tokenHash: inputHash }, { codeHash: inputHash }],
      },
      orderBy: { createdAt: "desc" },
    });

    if (!resetRecord) {
      throw new AppActionError(
        "Invalid or expired reset code/link. Request a new one.",
        "VALIDATION"
      );
    }

    const passwordHash = await hashPassword(parsed.newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: now },
      }),
    ]);

    return ok(
      { redirectTo: "/signin" },
      "Password updated! You can now sign in with your new password."
    );
  } catch (error) {
    return handleActionError(error);
  }
}

export async function sendCurrentUserPasswordResetLinkAction(): Promise<
  ActionResult<{
    delivered: boolean;
    email: string;
    devPreviewUrl?: string;
    devCode?: string;
  }>
> {
  try {
    const sessionUser = await requireUserAction();
    const user = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      throw new AppActionError("User account not found.", "UNAUTHORIZED");
    }

    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    const rawToken = crypto.randomBytes(32).toString("hex");
    const rawCode = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 20 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        email: user.email,
        tokenHash: hashResetValue(rawToken),
        codeHash: hashResetValue(rawCode),
        expiresAt,
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetUrl = `${appUrl}/reset-password?email=${encodeURIComponent(
      user.email
    )}&token=${rawToken}`;

    const mailResult = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
      code: rawCode,
    });

    return ok(
      {
        delivered: mailResult.delivered,
        email: user.email,
        devPreviewUrl: mailResult.devPreviewUrl,
        devCode: mailResult.devCode,
      },
      mailResult.delivered
        ? `Reset link sent to ${user.email}.`
        : `Dev preview ready for ${user.email} (add RESEND_API_KEY or SMTP in .env for live email delivery).`
    );
  } catch (error) {
    return handleActionError(error);
  }
}

export async function getCurrentUserBasicInfoAction(): Promise<
  ActionResult<{ name: string; email: string }>
> {
  try {
    const sessionUser = await requireUserAction();
    const user = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { name: true, email: true },
    });
    if (!user) {
      throw new AppActionError("User account not found.", "UNAUTHORIZED");
    }
    return ok({ name: user.name, email: user.email });
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateCurrentUserNameAction(
  name: string
): Promise<ActionResult<{ name: string }>> {
  try {
    const sessionUser = await requireUserAction();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 80) {
      throw new AppActionError(
        "Name must be between 2 and 80 characters.",
        "VALIDATION"
      );
    }
    const updated = await prisma.user.update({
      where: { id: sessionUser.id },
      data: { name: trimmed },
      select: { name: true },
    });
    return ok({ name: updated.name }, "Profile updated.");
  } catch (error) {
    return handleActionError(error);
  }
}
