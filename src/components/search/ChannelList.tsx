"use client";

import { useEffect, useRef } from "react";
import { Plus, Users } from "lucide-react";
import { getChannelEnterAction } from "@/utils/channels";
import { ChannelInput } from "./ChannelInput";

interface ChannelListProps {
  channels: string[];
  errors: Record<number, string>;
  canAdd: boolean;
  onChange: (index: number, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function ChannelList({
  channels,
  errors,
  canAdd,
  onChange,
  onAdd,
  onRemove,
}: ChannelListProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const pendingFocusRef = useRef<number | null>(null);

  useEffect(() => {
    const index = pendingFocusRef.current;
    if (index === null) return;

    pendingFocusRef.current = null;
    inputRefs.current[index]?.focus();
  }, [channels.length]);

  function handleChannelEnter(index: number) {
    const action = getChannelEnterAction(channels, index, canAdd);

    if (action.type === "focus") {
      inputRefs.current[action.index]?.focus();
      return;
    }

    if (action.type === "add") {
      pendingFocusRef.current = channels.length;
      onAdd();
    }
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="size-3.5 text-foreground" aria-hidden="true" />
          <h2 className="cf-label text-foreground">Channels</h2>
        </div>
        <span
          className="border border-border bg-surface-2 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-muted"
          aria-live="polite"
        >
          {channels.length} / 9 channels added
        </span>
      </div>

      <div className="space-y-0.5">
        {channels.map((value, index) => (
          <ChannelInput
            key={index}
            index={index}
            value={value}
            error={errors[index]}
            canRemove={channels.length > 1}
            inputRef={(element) => {
              inputRefs.current[index] = element;
            }}
            onChange={(next) => onChange(index, next)}
            onRemove={() => onRemove(index)}
            onEnter={() => handleChannelEnter(index)}
          />
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          onClick={onAdd}
          disabled={!canAdd}
          className="cf-btn cf-btn-secondary h-8 px-2.5 text-xs"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Add channel
        </button>
        <p className="text-xs text-muted">
          {canAdd
            ? "Paste a username or a full Twitch channel URL."
            : "Maximum of 9 channels reached."}
        </p>
      </div>
    </div>
  );
}
