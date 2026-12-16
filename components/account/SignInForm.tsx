"use client";

import { useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { acceptanceBtn, simpleInput } from "@/components/ui";
import { getErrorMessage } from "./utils";

interface SignInFormProps {
    client: SupabaseClient;
    onError: (message: string | null) => void;
    onStatus: (message: string | null) => void;
}

export function SignInForm({ client, onError, onStatus }: SignInFormProps) {
    const [email, setEmail] = useState("");
    const [isRecoveryMode, setIsRecoveryMode] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function sendSignInLink(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSubmitting(true);
        onError(null);
        onStatus(null);
        try {
            const { error } = await client.auth.signInWithOtp({
                email: email.trim(),
                options: {
                    emailRedirectTo: window.location.origin,
                    shouldCreateUser: !isRecoveryMode,
                },
            });
            if (error) {
                onError(error.message);
                return;
            }
            onStatus(isRecoveryMode
                ? "If an account exists for this email, check your inbox for a recovery sign-in link."
                : "Check your email for a sign-in link. First-time sign-in creates your account.");
        } catch (error) {
            onError(getErrorMessage(error, "Could not send the sign-in link."));
        } finally {
            setIsSubmitting(false);
        }
    }

    function toggleRecoveryMode() {
        setIsRecoveryMode((current) => !current);
        onStatus(null);
        onError(null);
    }

    return (
        <form onSubmit={sendSignInLink} className="space-y-2">
            <label className="block space-y-1 text-xs text-mono-300">
                <span>Email</span>
                <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={simpleInput}
                    placeholder="you@example.com"
                />
            </label>
            <button
                type="submit"
                disabled={isSubmitting}
                className={`${acceptanceBtn} min-h-10 w-full disabled:cursor-not-allowed disabled:opacity-50`}
            >
                {isSubmitting
                    ? "Sending link…"
                    : isRecoveryMode
                        ? "Send recovery link"
                        : "Email me a sign-in link"}
            </button>
            <p className="text-xs text-mono-400">
                {isRecoveryMode
                    ? "Recovery sends a fresh sign-in link only for an existing account. If you no longer control this inbox, recover it with your email provider."
                    : "We’ll email a one-time link. Your account is created the first time you sign in."}
            </p>
            <button
                type="button"
                disabled={isSubmitting}
                onClick={toggleRecoveryMode}
                className="text-left text-xs text-lavender-200 underline underline-offset-2 disabled:opacity-50"
            >
                {isRecoveryMode ? "Back to sign in" : "Recover an existing account"}
            </button>
        </form>
    );
}
