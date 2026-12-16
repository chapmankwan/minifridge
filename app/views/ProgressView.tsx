"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type SessionSet } from "@/lib/db";
import { baseBtn } from "@/components/ui";
import { getSessionVolume } from "./workout-metrics";

type ChartPoint = { label: string; value: number };
type ChartMetric = "weight" | "reps" | "volume";

function ProgressChart({ title, unit, points }: {
    title: string;
    unit: string;
    points: ChartPoint[];
}) {
    const width = 320;
    const plotLeft = 38;
    const plotRight = 312;
    const plotTop = 12;
    const plotBottom = 96;
    const maxValue = Math.max(1, ...points.map((point) => point.value));
    const chartPoints = points.map((point, index) => {
        const x = points.length === 1
            ? (plotLeft + plotRight) / 2
            : plotLeft + (index / (points.length - 1)) * (plotRight - plotLeft);
        const y = plotBottom - (point.value / maxValue) * (plotBottom - plotTop);
        return { ...point, x, y };
    });
    const chartDescription = points
        .map((point) => `${point.label}: ${point.value} ${unit}`)
        .join("; ");

    return (
        <figure className="min-w-0 rounded-2xl border border-mono-500/30 bg-mono-700/70 p-3">
            <figcaption className="mb-1">
                <p className="text-sm font-medium">{title}</p>
                <p className="text-xs text-mono-400">Last {points.length} {points.length === 1 ? "workout" : "workouts"} · {unit}</p>
            </figcaption>
            <svg
                viewBox={`0 0 ${width} 132`}
                role="img"
                aria-label={`${title}: ${chartDescription}`}
                className="aspect-[320/132] w-full overflow-visible"
            >
                <title>{title}</title>
                {[0, 0.5, 1].map((fraction) => {
                    const y = plotBottom - fraction * (plotBottom - plotTop);
                    return (
                        <g key={fraction}>
                            <line x1={plotLeft} x2={plotRight} y1={y} y2={y} stroke="var(--color-mono-600)" strokeWidth="1" />
                            <text x={plotLeft - 5} y={y + 3} textAnchor="end" fill="var(--color-mono-400)" fontSize="8">
                                {Math.round(maxValue * fraction).toLocaleString()}
                            </text>
                        </g>
                    );
                })}
                {chartPoints.length > 1 && (
                    <polyline
                        points={chartPoints.map(({ x, y }) => `${x},${y}`).join(" ")}
                        fill="none"
                        stroke="var(--color-lavender-400)"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                    />
                )}
                {chartPoints.map((point, index) => (
                    <circle
                        key={index}
                        cx={point.x}
                        cy={point.y}
                        r="3"
                        fill="var(--color-lavender-300)"
                    >
                        <title>{`${point.label}: ${point.value} ${unit}`}</title>
                    </circle>
                ))}
                {chartPoints.length > 0 && (
                    <>
                        <text x={chartPoints[0].x} y="119" textAnchor={chartPoints.length === 1 ? "middle" : "start"} fill="var(--color-mono-400)" fontSize="8">
                            {chartPoints[0].label}
                        </text>
                        {chartPoints.length > 1 && (
                            <text x={chartPoints[chartPoints.length - 1].x} y="119" textAnchor="end" fill="var(--color-mono-400)" fontSize="8">
                                {chartPoints[chartPoints.length - 1].label}
                            </text>
                        )}
                    </>
                )}
            </svg>
        </figure>
    );
}

export function ProgressView({ onBack }: { onBack: () => void }) {
    const [selectedExerciseId, setSelectedExerciseId] = useState("");
    const [selectedChart, setSelectedChart] = useState<ChartMetric>("weight");
    const sessions = useLiveQuery(
        () => db.sessions.orderBy("startedAt").reverse().toArray(),
        [],
        [],
    );
    const sets = useLiveQuery(() => db.sessionSets.toArray(), [], []);
    const exercises = useLiveQuery(() => db.exercises.toArray(), [], []);

    const completedSessions = sessions.filter((session) => session.status === "completed");
    const exerciseTypes = new Map(exercises.map((exercise) =>
        [exercise.id, exercise.type ?? "strength"] as const));
    const completedSessionIds = new Set(completedSessions.map((session) => session.id));
    const completedSets = sets.filter((set) => set.done && completedSessionIds.has(set.sessionId));
    const exerciseHistory = new Map<string, SessionSet[]>();

    for (const set of completedSets) {
        const history = exerciseHistory.get(set.exerciseId) ?? [];
        history.push(set);
        exerciseHistory.set(set.exerciseId, history);
    }

    const strengthExercises = exercises
        .filter((exercise) => (exercise.type ?? "strength") === "strength" && exerciseHistory.has(exercise.id))
        .sort((a, b) => a.name.localeCompare(b.name));
    const selectedExercise = strengthExercises.find((exercise) => exercise.id === selectedExerciseId)
        ?? strengthExercises[0];
    const selectedExerciseSets = selectedExercise
        ? exerciseHistory.get(selectedExercise.id) ?? []
        : [];
    const selectedSetsBySession = new Map<string, SessionSet[]>();
    for (const set of selectedExerciseSets) {
        const sessionSets = selectedSetsBySession.get(set.sessionId) ?? [];
        sessionSets.push(set);
        selectedSetsBySession.set(set.sessionId, sessionSets);
    }

    const exerciseProgressPoints = completedSessions
        .slice()
        .reverse()
        .flatMap((session) => {
            const sessionSets = selectedSetsBySession.get(session.id);
            if (!sessionSets?.length) return [];

            const timestamp = session.finishedAt ?? session.startedAt;
            const label = new Date(timestamp).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
            });
            return [{
                label,
                bestWeight: Math.max(...sessionSets.map((set) => set.weight)),
                bestReps: Math.max(...sessionSets.map((set) => set.reps)),
            }];
        })
        .slice(-12);
    const weightPoints = exerciseProgressPoints.map(({ label, bestWeight }) => ({ label, value: bestWeight }));
    const repPoints = exerciseProgressPoints.map(({ label, bestReps }) => ({ label, value: bestReps }));
    const volumePoints = completedSessions
        .slice(0, 12)
        .reverse()
        .map((session) => ({
            label: new Date(session.finishedAt ?? session.startedAt).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
            }),
            value: getSessionVolume(session, sets, exerciseTypes),
        }));

    return (
        <section className="space-y-5">
            <header className="flex items-start gap-3">
                <button type="button" onClick={onBack} className={`${baseBtn} min-h-10 shrink-0`}>
                    Back
                </button>
                <div>
                    <h2 className="text-lg font-semibold">Progress</h2>
                    <p className="mt-1 text-sm text-mono-300">Track strength, reps, and workout volume.</p>
                </div>
            </header>

            <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-mono-300">Progress charts</h3>

                {completedSessions.length === 0 ? (
                    <div className="rounded-2xl border border-mono-500/30 bg-mono-700/60 p-4 text-center">
                        <p className="text-sm text-mono-300">Complete a workout to start tracking progress.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <div role="group" aria-label="Progress chart metric" className="grid grid-cols-3 gap-1 rounded-xl bg-mono-700 p-1">
                            {(["weight", "reps", "volume"] as const).map((metric) => (
                                <button
                                    key={metric}
                                    type="button"
                                    aria-pressed={selectedChart === metric}
                                    onClick={() => setSelectedChart(metric)}
                                    className={`min-h-10 rounded-lg px-2 text-sm font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-300 ${
                                        selectedChart === metric
                                            ? "bg-lavender-500/30 text-lavender-200"
                                            : "text-mono-300 hover:bg-mono-600"
                                    }`}
                                >
                                    {metric}
                                </button>
                            ))}
                        </div>

                        {selectedChart !== "volume" && selectedExercise ? (
                            <>
                                <label className="block space-y-1 text-xs text-mono-400">
                                    <span>Strength exercise</span>
                                    <select
                                        value={selectedExercise.id}
                                        onChange={(event) => setSelectedExerciseId(event.target.value)}
                                        className="min-h-10 w-full rounded-lg border border-mono-500/30 bg-mono-700 px-3 text-sm text-mono-100 focus:border-lavender-300 focus:outline-none"
                                    >
                                        {strengthExercises.map((exercise) => (
                                            <option key={exercise.id} value={exercise.id}>{exercise.name}</option>
                                        ))}
                                    </select>
                                </label>
                                <ProgressChart
                                    title={`${selectedExercise.name} · ${selectedChart}`}
                                    unit={selectedChart === "weight" ? "lbs" : "reps"}
                                    points={selectedChart === "weight" ? weightPoints : repPoints}
                                />
                            </>
                        ) : selectedChart === "volume" ? (
                            <ProgressChart title="Workout volume" unit="lbs" points={volumePoints} />
                        ) : (
                            <div className="rounded-2xl border border-mono-500/30 bg-mono-700/60 p-4 text-center">
                                <p className="text-sm text-mono-300">Complete a strength exercise to chart weight and reps.</p>
                            </div>
                        )}
                    </div>
                )}
            </section>
        </section>
    );
}
