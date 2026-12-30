"use client";

import { useEffect, useRef } from "react";
import { Plus } from "lucide-react";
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
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[13px] font-medium text-foreground">Channels</h2>
        <span
          className="font-mono text-[11px] text-muted tabular-nums"
          aria-live="polite"
        >
          {channels.length} / 9
        </span>
      </div>

      <div className="mt-2 space-y-2">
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
          className="cf-btn cf-btn-secondary h-9 px-3 text-xs"
        >
          <Plus aria-hidden="true" />
          Add channel
        </button>
        <p className="text-xs leading-5 text-muted">
          {canAdd
            ? "Paste a username or a full Twitch channel URL."
            : "Maximum of 9 channels reached."}
        </p>
      </div>
    </div>
  );
}
