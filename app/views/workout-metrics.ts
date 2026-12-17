import type { Session, SessionSet } from "@/lib/db";

export function getSessionVolume(
    session: Session,
    sets: SessionSet[],
    exerciseTypes: Map<string, "strength" | "cardio">,
) {
    if (session.totalVolume !== undefined) return session.totalVolume;

    return sets
        .filter((set) => set.sessionId === session.id && set.done)
        .reduce((total, set) =>
            total + (exerciseTypes.get(set.exerciseId) === "cardio" ? 0 : set.weight * set.reps),
        0);
}
