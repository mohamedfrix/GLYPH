"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";

type Group = { id: string; name: string; code: string };
type User = { name: string; group_code: string | null };

export default function AuthClient({
  groups,
  initialUser,
}: {
  groups: Group[];
  initialUser: User | null;
}) {
  const router = useRouter();
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const [step, setStep] = useState<"signin" | "group">(initialUser ? "group" : "signin");
  const [name, setName] = useState(initialUser?.name ?? "");
  const [group, setGroup] = useState<string>("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCredential(credential: string) {
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error("Google sign-in failed");

      if (data.needsGroup) {
        setName(data.user?.name ?? "");
        setStep("group");
      } else {
        router.push("/app");
        router.refresh();
      }
    } catch {
      setError("Sign-in failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function joinAsGuest() {
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/guest", { method: "POST" });
      if (!response.ok) throw new Error("Guest sign-in failed");
      router.push("/app");
      router.refresh();
    } catch {
      setError("Could not start a guest round. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveGroup() {
    if (!group) return;
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/group", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ group }),
      });
      if (!response.ok) throw new Error("Group save failed");
      router.push("/app");
      router.refresh();
    } catch {
      setError("Could not save your group. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="field field--lavender auth-page">
      <div className="card card--hero auth-card">
        <Link href="/" className="auth-logo" aria-label="GLYPH home">
          <Image
            src="/brand/logo/svg/B2-lockup-horizontal-short-onlight.svg"
            alt="GLYPH"
            width={220}
            height={44}
            priority
            unoptimized
          />
        </Link>

        {step === "signin" ? (
          <>
            <h1>Sign in to play</h1>
            <p className="auth-sub">One tap. Your digits count for your group and your rank.</p>

            {clientId ? (
              <div className="google-wrap">
                <GoogleOAuthProvider clientId={clientId} locale="en">
                  <GoogleLogin
                    onSuccess={(response) => {
                      if (response.credential) void handleCredential(response.credential);
                    }}
                    onError={() => setError("Google sign-in was cancelled.")}
                    theme="outline"
                    size="large"
                    shape="pill"
                    text="signin_with"
                    logo_alignment="left"
                    width={320}
                  />
                </GoogleOAuthProvider>
              </div>
            ) : (
              <p className="auth-error">Google client ID is not configured.</p>
            )}

            <div className="reasons">
              <div className="reason">
                <span className="reason-num" style={{ background: "var(--magenta)" }}>01</span>
                <p>Every digit you draw counts for your group.</p>
              </div>
              <div className="reason">
                <span className="reason-num" style={{ background: "var(--paper)" }}>02</span>
                <p>Your streak, XP and rank follow you.</p>
              </div>
              <div className="reason">
                <span className="reason-num" style={{ background: "var(--paper)" }}>03</span>
                <p>Your leader exports the group&apos;s data for the report.</p>
              </div>
            </div>

            <button className="link" type="button" onClick={() => void joinAsGuest()} disabled={busy} style={{ textAlign: "left" }}>
              Try one round without an account
            </button>

            <p className="auth-note">
              We store your Google name and email, your group, and your drawings and labels, only for
              the Lab 8 dataset and report. Your email is never public.
            </p>
            {error ? <p className="auth-error">{error}</p> : null}
          </>
        ) : (
          <>
            <p className="label">Step 2 of 2{name ? ` · signed in as ${name}` : ""}</p>
            <h1>Pick your group</h1>
            <p className="auth-sub">
              Your digits count toward this group&apos;s quota. Ask your group leader if you are not
              sure.
            </p>
            <div className="group-grid" role="radiogroup" aria-label="Group">
              {groups.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  className="group-btn"
                  aria-pressed={group === item.code}
                  onClick={() => setGroup(item.code)}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <button className="btn btn--primary" type="button" onClick={() => void saveGroup()} disabled={!group || busy}>
              {group ? `Continue as ${group.toUpperCase()}` : "Pick a group"}
            </button>
            {error ? <p className="auth-error">{error}</p> : null}
          </>
        )}
      </div>
    </main>
  );
}
