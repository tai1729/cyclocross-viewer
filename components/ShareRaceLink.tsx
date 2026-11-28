"use client";

import { Check, Copy, Share, Share2, X } from "lucide-react";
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
      <label htmlFor={urlFieldId} className="sr-only">
        共有するリンク
      </label>
      <div className="flex min-w-0 items-center gap-1 rounded-xl border border-border bg-paper p-1 pl-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <input
          ref={urlFieldRef}
          id={urlFieldId}
          type="text"
          readOnly
          value={url}
          title={url}
          onFocus={(event) => event.currentTarget.select()}
          className="min-h-11 w-full min-w-0 flex-1 truncate bg-transparent font-mono text-xs text-ink-soft outline-none"
        />
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground outline-none transition-colors hover:bg-primary/90 active:bg-primary/80 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {status === "copied" ? (
            <Check aria-hidden="true" className="size-4" />
          ) : (
            <Copy aria-hidden="true" className="size-4" />
          )}
          {status === "copied" ? "コピーしました ✓" : "コピー"}
        </button>
      </div>
      <label
        htmlFor={checkboxId}
        className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border p-3 text-sm transition-colors hover:bg-muted/60 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
      >
        <input
          id={checkboxId}
          type="checkbox"
          checked={includeView}
          onChange={(event) => onIncludeViewChange(event.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-primary outline-none"
        />
        <span>
          <span className="font-semibold">今の表示を含める</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            カテゴリー・選手・グラフの状態もリンクに入れます
          </span>
        </span>
      </label>
      {canNativeShare ? (
        <button
          type="button"
          onClick={onNativeShare}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground outline-none transition-colors hover:bg-muted active:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Share aria-hidden="true" className="size-4" />
          ほかのアプリで共有…
        </button>
      ) : null}
      <p aria-live="polite" className="min-h-5 text-center text-xs text-muted-foreground">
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
  const resetTimerRef = useRef<number | null>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("");
  const [includeView, setIncludeView] = useState(false);
  const [status, setStatus] = useState<ShareCopyStatus>("idle");
  const [canNativeShare, setCanNativeShare] = useState(false);
  const url = buildRaceShareUrl(origin, meetId, state, includeView);

  useEffect(
    () => () => {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    },
    [],
  );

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
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(() => setStatus("idle"), 2000);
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
        className="size-11 shrink-0 rounded-full lg:w-auto lg:px-4"
        aria-label="共有"
        aria-haspopup="dialog"
        onClick={openPanel}
      >
        <Share2 aria-hidden="true" className="size-[18px]" />
        <span className="hidden lg:inline">共有</span>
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
          <div aria-hidden="true" className="share-dialog__handle" />
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} className="text-base font-bold">
              このページを共有
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 rounded-full text-muted-foreground"
              aria-label="閉じる"
              onClick={() => setOpen(false)}
            >
              <X aria-hidden="true" className="size-5" />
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
