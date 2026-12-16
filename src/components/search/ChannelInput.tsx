"use client";

import { useState, type Ref } from "react";
import { AlertCircle, AtSign, Link2, X } from "lucide-react";
import { extractUsername, validateUsername } from "@/utils/validation";

interface ChannelInputProps {
  index: number;
  value: string;
  error?: string;
  canRemove: boolean;
  inputRef?: Ref<HTMLInputElement>;
  onChange: (value: string) => void;
  onRemove: () => void;
  onEnter?: () => void;
}

export function ChannelInput({
  index,
  value,
  error,
  canRemove,
  inputRef,
  onChange,
  onRemove,
  onEnter,
}: ChannelInputProps) {
  const inputId = `channel-input-${index}`;
  const errorId = `channel-error-${index}`;
  const [touched, setTouched] = useState(false);
  const extracted = extractUsername(value);
  const looksLikeUrl = /twitch\.tv/i.test(value);
  const isValidPreview =
    extracted.length > 0 && validateUsername(value) === null;

  return (
    <div className="group">
      <label htmlFor={inputId} className="sr-only">
        Twitch channel {index + 1}
      </label>
      <div className="relative">
        <AtSign
          className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted transition-colors group-focus-within:text-accent"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            onEnter?.();
          }}
          onBlur={() => setTouched(true)}
          placeholder="twitch.tv/channel or channel name"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="cf-input h-11 pl-9 pr-10 text-sm"
        />
        {canRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove channel ${index + 1}`}
            className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center border border-transparent text-muted transition-colors hover:border-danger hover:text-danger"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="mt-1.5 min-h-[17px] text-[11px]">
        {error ? (
          <p
            id={errorId}
            className="flex items-center gap-1.5 font-medium text-danger"
          >
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : value && looksLikeUrl && isValidPreview ? (
          <p className="flex items-center gap-1.5 text-muted">
            <Link2 className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
            Will search for{" "}
            <span className="font-semibold text-foreground">@{extracted}</span>
          </p>
        ) : value && touched && !isValidPreview ? (
          <p className="flex items-center gap-1.5 text-muted">
            <AlertCircle className="size-3.5 shrink-0 text-warning" aria-hidden="true" />
            Use 4-25 letters, numbers or underscores.
          </p>
        ) : null}
      </div>
    </div>
  );
}
