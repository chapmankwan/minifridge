"use client";

import { useState } from "react";
import { Sheet } from "./index";
import { SET_TYPE_OPTIONS, type SetType } from "@/lib/set-types";

export interface SupersetTarget {
  id: string;
  label: string;
}

export interface SettingSetTypeSheetProps {
  title: string;
  onClose: () => void;
  onSelect: (setType: SetType, supersetTargetId?: string) => Promise<void> | void;
  supersetTargets?: SupersetTarget[];
  initialSupersetTargetId?: string;
}

export function SettingSetTypeSheet({
  title,
  onClose,
  onSelect,
  supersetTargets = [],
  initialSupersetTargetId,
}: SettingSetTypeSheetProps) {
  const [selectedSupersetTargetId, setSelectedSupersetTargetId] = useState(() =>
    initialSupersetTargetId && supersetTargets.some((target) => target.id === initialSupersetTargetId)
      ? initialSupersetTargetId
      : supersetTargets[0]?.id ?? "",
  );

  return (
    <Sheet title={title} onClose={onClose}>
      {(closeSheet) => <ul className="space-y-2">
        {SET_TYPE_OPTIONS.map((option) => option.value === "superset" ? (
          <li key={option.value} className="space-y-2 rounded-lg bg-mono-700 p-3">
            <p className="text-sm font-medium">{option.label}</p>
            {supersetTargets.length === 0 ? (
              <p className="text-xs text-mono-300">Add another exercise to link a superset.</p>
            ) : (
              <>
                <label className="block space-y-1 text-xs text-mono-300">
                  <span>Link to exercise</span>
                  <select
                    value={selectedSupersetTargetId}
                    onChange={(event) => setSelectedSupersetTargetId(event.target.value)}
                    className="min-h-10 w-full rounded-lg border border-mono-500/30 bg-mono-800 px-3 text-sm text-mono-100 focus:border-lavender-300 focus:outline-none"
                  >
                    {supersetTargets.map((target) => (
                      <option key={target.id} value={target.id}>{target.label}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="min-h-9 w-full rounded-lg bg-mono-600 px-3 text-left text-sm hover:bg-mono-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-300"
                  onClick={async () => {
                    await onSelect("superset", selectedSupersetTargetId);
                    closeSheet();
                  }}
                >
                  Link superset
                </button>
              </>
            )}
          </li>
        ) : (
          <li key={option.value}>
            <button
              type="button"
              className="min-h-10 w-full rounded-lg bg-mono-700 px-3 text-left text-sm hover:bg-mono-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-300"
              onClick={async () => {
                await onSelect(option.value);
                closeSheet();
              }}
            >
              {option.label}
            </button>
          </li>
        ))}
      </ul>}
    </Sheet>
  );
}
