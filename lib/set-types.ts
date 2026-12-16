export type SetType = "normal" | "warm-up" | "drop" | "back-down" | "superset";

export const SET_TYPE_OPTIONS: { value: SetType; label: string }[] = [
  { value: "normal", label: "Regular set" },
  { value: "warm-up", label: "Warm-up set" },
  { value: "drop", label: "Drop set" },
  { value: "back-down", label: "Back-down set" },
  { value: "superset", label: "Superset" },
];

export const SET_TYPE_SHORT_LABELS: Partial<Record<SetType, string>> = {
  "warm-up": "W",
  "back-down": "B",
  drop: "D",
  superset: "S",
};

export function getCountedSetNumber(sets: readonly { setType?: SetType }[], index: number) {
  const currentSet = sets[index];
  if (!currentSet || (currentSet.setType ?? "normal") !== "normal") return null;

  return sets
    .slice(0, index + 1)
    .filter((set) => (set.setType ?? "normal") === "normal")
    .length;
}

export function getSetTypeLabel(setType: SetType | undefined) {
  return SET_TYPE_OPTIONS.find((option) => option.value === (setType ?? "normal"))?.label ?? "Regular set";
}

export function getSetTypeTitle(setType: SetType | undefined, countedNumber: number | null) {
  if (!setType || setType === "normal") return `Set ${countedNumber ?? 1} type`;
  return `${getSetTypeLabel(setType)} type`;
}
