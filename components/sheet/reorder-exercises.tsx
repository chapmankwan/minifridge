"use client";

import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { baseBtn, acceptanceBtn } from "@/components/ui";
import { Sheet } from "./index";

export type ReorderableExercise = {
  id: string;
  name: string;
};

export interface ReorderExercisesSheetProps {
  exercises: ReorderableExercise[];
  onClose: () => void;
  onSave: (orderedIds: string[]) => Promise<boolean | void>;
}

function SortableExerciseItem({
  exercise,
  index,
  isSaving,
}: {
  exercise: ReorderableExercise;
  index: number;
  isSaving: boolean;
}) {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: exercise.id, disabled: isSaving });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`flex items-center gap-2 rounded-lg bg-mono-700 px-3 py-2 ${
        isDragging ? "relative z-10 opacity-70 shadow-lg" : ""
      }`}
    >
      <span className="min-w-0 flex-1 truncate">
        <span className="mr-2 text-xs text-mono-400">{index + 1}.</span>
        {exercise.name}
      </span>
      <button
        ref={setActivatorNodeRef}
        type="button"
        disabled={isSaving}
        aria-label={`Reorder ${exercise.name}, position ${index + 1}`}
        title="Drag to reorder"
        className={`${baseBtn} grid size-9 shrink-0 touch-none cursor-grab place-items-center p-0 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-30`}
        {...attributes}
        {...listeners}
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="size-4">
          <circle cx="5" cy="3" r="1" />
          <circle cx="11" cy="3" r="1" />
          <circle cx="5" cy="8" r="1" />
          <circle cx="11" cy="8" r="1" />
          <circle cx="5" cy="13" r="1" />
          <circle cx="11" cy="13" r="1" />
        </svg>
      </button>
    </li>
  );
}

export function ReorderExercisesSheet({ exercises, onClose, onSave }: ReorderExercisesSheetProps) {
  const [orderedExercises, setOrderedExercises] = useState(exercises);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasChanges = orderedExercises.some((exercise, index) => exercise.id !== exercises[index]?.id);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    setOrderedExercises((current) => {
      const activeIndex = current.findIndex((exercise) => exercise.id === String(active.id));
      const overIndex = current.findIndex((exercise) => exercise.id === String(over.id));
      if (activeIndex === -1 || overIndex === -1) return current;
      return arrayMove(current, activeIndex, overIndex);
    });
    setError(null);
  }

  async function saveOrder(closeSheet: () => void) {
    setIsSaving(true);
    setError(null);
    try {
      const saved = await onSave(orderedExercises.map((exercise) => exercise.id));
      if (saved === false) {
        setError("The exercise list changed before the order could be saved. Close and reopen this sheet.");
        return;
      }
      closeSheet();
    } catch (saveError) {
      console.error("Failed to save exercise order", saveError);
      setError("Could not save the exercise order. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Sheet
      title="Reorder exercises"
      onClose={onClose}
      action={(closeSheet) => (
        <button
          type="button"
          disabled={!hasChanges || isSaving}
          className={`${acceptanceBtn} disabled:cursor-not-allowed disabled:opacity-40`}
          onClick={() => void saveOrder(closeSheet)}
        >
          {isSaving ? "Saving..." : "Save"}
        </button>
      )}
    >
      <p className="mb-3 text-sm text-mono-300">
        Drag the handle to reorder. Keyboard users can focus a handle and press Space, then use the arrow keys.
      </p>
      {error && <p role="alert" className="mb-3 text-sm text-blush-300">{error}</p>}
      <DndContext
        sensors={sensors}
        modifiers={[restrictToVerticalAxis]}
        collisionDetection={closestCenter}
        onDragStart={() => setError(null)}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={orderedExercises.map((exercise) => exercise.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol className="space-y-2">
            {orderedExercises.map((exercise, index) => (
              <SortableExerciseItem
                key={exercise.id}
                exercise={exercise}
                index={index}
                isSaving={isSaving}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </Sheet>
  );
}
