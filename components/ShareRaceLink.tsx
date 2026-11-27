"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { buildRaceShareUrl } from "@/lib/shareLink";
import type { RaceUrlState } from "@/lib/urlState";

export type ShareCopyStatus = "idle" | "copied" | "failed";

interface ShareRaceLinkPanelProps {
  url: string;
  includeView: boolean;
  onIncludeViewChange: (value: boolean) => void;
  status: ShareCopyStatus;
  canNativeShare: boolean;
  onCopy: () => void;
  onNativeShare: () => void;
  urlFieldRef?: React.Ref<HTMLInputElement>;
}

const actionClassName =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted active:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";

export function ShareRaceLinkPanel({
  url,
  includeView,
  onIncludeViewChange,
  status,
  canNativeShare,
  onCopy,
  onNativeShare,
  urlFieldRef,
}: ShareRaceLinkPanelProps) {
  const checkboxId = useId();
  const urlFieldId = useId();

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <label
        htmlFor={checkboxId}
        className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
      >
        <input
          id={checkboxId}
          type="checkbox"
          checked={includeView}
          onChange={(event) => onIncludeViewChange(event.target.checked)}
          className="size-5 shrink-0 accent-primary"
        />
        <span>
          今の表示を含める
          <span className="block text-xs text-muted-foreground">
            カテゴリー・選手・比較・グラフの状態をリンクに入れます
          </span>
        </span>
      </label>
      <div className="flex min-w-0 flex-col gap-1">
        <label htmlFor={urlFieldId} className="text-xs text-muted-foreground">
          共有するリンク
        </label>
        <input
          ref={urlFieldRef}
          id={urlFieldId}
          type="text"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-muted/40 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onCopy} className={actionClassName}>
          リンクをコピー
        </button>
        {canNativeShare ? (
          <button
            type="button"
            onClick={onNativeShare}
            className={actionClassName}
          >
            共有…
          </button>
        ) : null}
      </div>
      <p aria-live="polite" className="min-h-5 text-sm">
        {status === "copied"
          ? "コピーしました"
          : status === "failed"
            ? "コピーできませんでした。リンクを選択してコピーしてください"
            : ""}
      </p>
    </div>
  );
}

interface ShareRaceLinkProps {
  meetId: string;
  state: RaceUrlState | null;
}

export function ShareRaceLink({ meetId, state }: ShareRaceLinkProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const urlFieldRef = useRef<HTMLInputElement | null>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("");
  const [includeView, setIncludeView] = useState(false);
  const [status, setStatus] = useState<ShareCopyStatus>("idle");
  const [canNativeShare, setCanNativeShare] = useState(false);
  const url = buildRaceShareUrl(origin, meetId, state, includeView);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function openPanel() {
    setOrigin(window.location.origin);
    setCanNativeShare(typeof navigator.share === "function");
    setIncludeView(false);
    setStatus("idle");
    setOpen(true);
  }

  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("unavailable");
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
      urlFieldRef.current?.select();
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ url });
    } catch {
      // The user dismissed the share sheet; nothing to report.
    }
  }

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        className="min-h-11 shrink-0"
        aria-haspopup="dialog"
        onClick={openPanel}
      >
        共有
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="share-dialog"
        onClose={() => {
          setOpen(false);
          triggerRef.current?.focus({ preventScroll: true });
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        <div className="share-dialog__content">
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} className="text-base font-semibold">
              このページを共有
            </h2>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11"
              aria-label="閉じる"
              onClick={() => setOpen(false)}
            >
              ×
            </Button>
          </div>
          <ShareRaceLinkPanel
            url={url}
            includeView={includeView}
            onIncludeViewChange={(value) => {
              setIncludeView(value);
              setStatus("idle");
            }}
            status={status}
            canNativeShare={canNativeShare}
            onCopy={copy}
            onNativeShare={nativeShare}
            urlFieldRef={urlFieldRef}
          />
        </div>
      </dialog>
    </>
  );
}
