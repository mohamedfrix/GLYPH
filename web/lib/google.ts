import { createRemoteJWKSet, jwtVerify } from "jose";
import { serverEnv } from "./env";

export type GoogleProfile = {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
};

// Google publishes the ID-token signing keys here. A remote JWKS is cached by
// jose and works in both Node and Workers; google-auth-library's Node transport
// is not reliable in the Workers runtime.
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export async function verifyGoogleCredential(credential: string): Promise<GoogleProfile> {
  const audience = serverEnv("GOOGLE_CLIENT_ID");
  if (!audience) throw new Error("Missing GOOGLE_CLIENT_ID");

  const { payload } = await jwtVerify(credential, GOOGLE_JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience,
  });

  const sub = typeof payload.sub === "string" ? payload.sub : "";
  const email = typeof payload.email === "string" ? payload.email : "";
  const emailVerified = payload.email_verified === true || payload.email_verified === "true";
  const name = typeof payload.name === "string" ? payload.name : email.split("@")[0];

  if (!sub || !email || !emailVerified) {
    throw new Error("Google account is missing a verified email");
  }

  return {
    sub,
    email,
    name,
    picture: typeof payload.picture === "string" ? payload.picture : null,
  };
}
