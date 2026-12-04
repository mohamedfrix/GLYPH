import { OAuth2Client } from "google-auth-library";
import { serverEnv } from "./env";

export type GoogleProfile = {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
};

let client: OAuth2Client | null = null;

function getClient(): OAuth2Client {
  const clientId = serverEnv("GOOGLE_CLIENT_ID");
  if (!clientId) throw new Error("Missing GOOGLE_CLIENT_ID");
  client ??= new OAuth2Client(clientId);
  return client;
}

export async function verifyGoogleCredential(credential: string): Promise<GoogleProfile> {
  const audience = serverEnv("GOOGLE_CLIENT_ID");
  if (!audience) throw new Error("Missing GOOGLE_CLIENT_ID");

  const ticket = await getClient().verifyIdToken({ idToken: credential, audience });
  const payload = ticket.getPayload();

  if (!payload?.sub || !payload.email || !payload.email_verified) {
    throw new Error("Google account is missing a verified email");
  }

  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name ?? payload.email.split("@")[0],
    picture: payload.picture ?? null,
  };
}
