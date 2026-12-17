"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type SyncConflict, type SyncConflictVersion } from "@/lib/db";
import { resolveSyncConflict } from "@/lib/sync";
import { acceptanceBtn, baseBtn } from "@/components/ui";
import { getErrorMessage } from "./utils";

interface ConflictsSectionProps {
    onError: (message: string | null) => void;
}

function tableLabel(table: SyncConflict["table"]) {
    switch (table) {
        case "exercises": return "Exercise";
        case "templates": return "Routine";
        case "templateExercises": return "Routine exercise";
        case "sessions": return "Workout";
        case "sessionSets": return "Workout set";
    }
}

function versionLabel(table: SyncConflict["table"], version: SyncConflictVersion) {
    if (version.deleted) return "Deleted";
    const payload = version.payload;
    if (!payload) return "Unavailable";

    if (table === "sessionSets") {
        const setNumber = typeof payload.setNumber === "number" ? `Set ${payload.setNumber}` : "Workout set";
        const reps = typeof payload.reps === "number" ? `${payload.reps} reps` : null;
        const weight = typeof payload.weight === "number" ? `${payload.weight} weight` : null;
        const duration = typeof payload.durationMinutes === "number" ? `${payload.durationMinutes} min` : null;
        return [setNumber, reps, weight, duration].filter(Boolean).join(" · ");
    }

    for (const field of ["name", "exerciseId", "id"]) {
        if (typeof payload[field] === "string") return payload[field];
    }
    return "Changed";
}

export function ConflictsSection({ onError }: ConflictsSectionProps) {
    const [resolvingConflict, setResolvingConflict] = useState<string | null>(null);
    const conflicts = useLiveQuery(
        () => db.syncConflicts.toArray().then((items) => items.sort((a, b) => a.detectedAt - b.detectedAt)),
        [],
        [],
    );

    async function resolveConflict(conflict: SyncConflict, choice: "local" | "server") {
        setResolvingConflict(conflict.key);
        onError(null);
        try {
            await resolveSyncConflict(conflict.table, conflict.recordId, choice);
        } catch (error) {
            onError(getErrorMessage(error, "Could not resolve this sync conflict."));
        } finally {
            setResolvingConflict(null);
        }
    }

    if (!conflicts || conflicts.length === 0) return null;

    return (
        <div className="space-y-3 border-t border-mono-500/30 pt-3" aria-live="polite">
            <div>
                <h3 className="text-sm font-semibold">Resolve conflicting changes</h3>
                <p className="mt-1 text-xs text-mono-300">
                    Both versions are kept until you choose which one to keep.
                </p>
            </div>
            <ul className="space-y-3">
                {conflicts.map((conflict) => (
                    <li key={conflict.key} className="space-y-2 rounded-xl border border-mono-500/30 p-3">
                        <p className="text-sm font-medium">{tableLabel(conflict.table)}</p>
                        <div className="grid gap-2 text-xs text-mono-300 sm:grid-cols-2">
                            <p><span className="text-mono-100">This device:</span> {versionLabel(conflict.table, conflict.local)}</p>
                            <p><span className="text-mono-100">Synced version:</span> {versionLabel(conflict.table, conflict.server)}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                disabled={resolvingConflict !== null}
                                onClick={() => void resolveConflict(conflict, "local")}
                                className={`${acceptanceBtn} min-h-9 disabled:cursor-not-allowed disabled:opacity-50`}
                            >
                                Keep this device
                            </button>
                            <button
                                type="button"
                                disabled={resolvingConflict !== null}
                                onClick={() => void resolveConflict(conflict, "server")}
                                className={`${baseBtn} min-h-9 disabled:cursor-not-allowed disabled:opacity-50`}
                            >
                                Use synced version
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
