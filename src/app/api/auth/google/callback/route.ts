import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie } from "@/lib/auth";
import { seedDefaultCategoriesForUser } from "@/lib/default-categories";
import { prisma } from "@/lib/prisma";

interface GoogleTokenResponse {
  access_token?: string;
  id_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

function redirectWithError(req: NextRequest, message: string) {
  const url = new URL("/signin", req.url);
  url.searchParams.set("error", message);
  return NextResponse.redirect(url);
}

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return redirectWithError(req, "Google Sign-In is not configured on the server.");
  }

  const { searchParams } = req.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");
  const storedState = req.cookies.get("pf_google_oauth_state")?.value;

  if (oauthError) {
    return redirectWithError(req, "Google Sign-In was cancelled or denied.");
  }

  if (!code || !state || !storedState || state !== storedState) {
    return redirectWithError(req, "Invalid Google OAuth state. Please try again.");
  }

  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    const redirectUri = `${baseUrl}/api/auth/google/callback`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenRes.ok || !tokenData.access_token) {
      return redirectWithError(req, "Failed to verify Google authorization code.");
    }

    const userInfoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userInfoRes.ok) {
      return redirectWithError(req, "Unable to fetch your Google profile.");
    }

    const profile = (await userInfoRes.json()) as GoogleUserInfo;
    if (!profile.email || !profile.sub) {
      return redirectWithError(req, "Google account did not provide an email address.");
    }

    if (profile.email_verified === false) {
      return redirectWithError(req, "Your Google email address is not verified.");
    }

    const normalizedEmail = profile.email.trim().toLowerCase();

    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: profile.name?.trim() || normalizedEmail.split("@")[0],
          image: profile.picture ?? null,
          role: "USER",
        },
      });
    } else if (profile.picture && !user.image) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { image: profile.picture },
      });
    }

    await prisma.oAuthAccount.upsert({
      where: {
        provider_providerAccountId: {
          provider: "google",
          providerAccountId: profile.sub,
        },
      },
      create: {
        userId: user.id,
        provider: "google",
        providerAccountId: profile.sub,
      },
      update: {},
    });

    await seedDefaultCategoriesForUser(user.id);

    await createSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: "USER",
    });

    const res = NextResponse.redirect(new URL("/dashboard", req.url));
    res.cookies.delete("pf_google_oauth_state");
    return res;
  } catch (err) {
    console.error("[GoogleOAuthCallback]", err);
    return redirectWithError(req, "Unexpected error during Google Sign-In.");
  }
}
