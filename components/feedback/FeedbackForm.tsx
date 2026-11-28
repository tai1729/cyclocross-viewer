"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import {
  getFeedbackCategoryOptions,
  validateFeedbackContext,
  type FeedbackCategory,
  type FeedbackContext,
} from "@/lib/feedback/feedbackSchema";
import { buildFeedbackContext, getFeedbackReturnPath } from "@/lib/feedback/context";
import { FEEDBACK_SNAPSHOT_STORAGE_KEY } from "@/components/feedback/FeedbackEntry";

const CATEGORY_ERROR_ID = "feedback-category-error";
const MESSAGE_ERROR_ID = "feedback-message-error";
const CONTACT_ERROR_ID = "feedback-contact-error";
const MESSAGE_HINT_ID = "feedback-message-hint";

type FieldErrors = Partial<Record<"category" | "message" | "contactEmail", string>>;

interface StoredFeedbackSnapshot {
  context?: unknown;
  returnTo?: unknown;
}

interface FeedbackFormState {
  context: FeedbackContext;
  returnTo: string;
  fromEntry: boolean;
}

function clearFeedbackSnapshot(): void {
  try {
    window.sessionStorage.removeItem(FEEDBACK_SNAPSHOT_STORAGE_KEY);
  } catch {
    // Session storage is best-effort.
  }
}

function readFeedbackFormState(): FeedbackFormState {
  const fallback: FeedbackFormState = {
    context: buildFeedbackContext(),
    returnTo: "/",
    fromEntry: false,
  };

  try {
    const raw = window.sessionStorage.getItem(FEEDBACK_SNAPSHOT_STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as StoredFeedbackSnapshot;
    const context = validateFeedbackContext(parsed.context);
    const returnTo = typeof parsed.returnTo === "string" ? parsed.returnTo : "/";
    if (!context || !returnTo.startsWith("/") || returnTo.startsWith("//")) {
      clearFeedbackSnapshot();
      return fallback;
    }

    return {
      context,
      returnTo: getFeedbackReturnPath(returnTo),
      fromEntry: true,
    };
  } catch {
    clearFeedbackSnapshot();
    return fallback;
  }
}

function formUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function firstErrorField(errors: FieldErrors): keyof FieldErrors | undefined {
  return errors.category ? "category" : errors.message ? "message" : errors.contactEmail ? "contactEmail" : undefined;
}

const MESSAGE_PLACEHOLDERS: Readonly<Record<FeedbackCategory | "", string>> = {
  "": "例: どの画面で、何をしようとして、何が起きたか",
  usability: "例: スマホで比較する選手を選ぶ操作がしにくい",
  understanding: "例: 「周回差」のグラフの見方が分からない",
  display: "例: ラップのグラフで線が途中で切れて表示される",
  data: "例: 2026-11-15 もみじ第4戦 ME1 のラップが1周少ない",
  feature: "例: 選手ごとにシーズンの成績をまとめて見られる機能が欲しい",
  other: "例: 気づいたことを自由に書いてください",
};

/** 選んだ種類に合わせた、内容の入力欄の例文。 */
export function getFeedbackMessagePlaceholder(category: FeedbackCategory | ""): string {
  return MESSAGE_PLACEHOLDERS[category];
}

function emailLooksValid(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function FeedbackForm() {
  const [category, setCategory] = useState<FeedbackCategory | "">("");
  const [message, setMessage] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [formState, setFormState] = useState<FeedbackFormState>(() => ({
    context: buildFeedbackContext({ location: { pathname: "/feedback", search: "" } }),
    returnTo: "/",
    fromEntry: false,
  }));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const categoryRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const websiteRef = useRef<HTMLInputElement>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLElement>(null);
  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    startTransition(() => setFormState(readFeedbackFormState()));
  }, []);

  useEffect(() => {
    if (submitError) errorSummaryRef.current?.focus();
  }, [submitError]);

  useEffect(() => {
    if (isSuccess) successRef.current?.focus();
  }, [isSuccess]);

  function focusField(field: keyof FieldErrors | undefined) {
    if (field === "category") categoryRef.current?.focus();
    if (field === "message") messageRef.current?.focus();
    if (field === "contactEmail") contactRef.current?.focus();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending || isSuccess) return;

    const nextErrors: FieldErrors = {};
    const trimmedMessage = message.trim();
    const trimmedContact = contactEmail.trim();
    if (!category) nextErrors.category = "カテゴリーを選択してください。";
    if ([...trimmedMessage].length < 1 || [...trimmedMessage].length > 4000 || /^[\s\p{Cc}\p{Cf}]*$/u.test(trimmedMessage)) {
      nextErrors.message = "内容を1〜4000文字で入力してください。";
    }
    if (trimmedContact && ([...trimmedContact].length > 254 || !emailLooksValid(trimmedContact))) {
      nextErrors.contactEmail = "連絡先の形式を確認してください。";
    }

    setErrors(nextErrors);
    setSubmitError("");
    const firstInvalid = firstErrorField(nextErrors);
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    const idempotencyKey = idempotencyKeyRef.current ?? formUuid();
    idempotencyKeyRef.current = idempotencyKey;
    const payload = {
      schemaVersion: 1 as const,
      category: category as FeedbackCategory,
      message: trimmedMessage,
      ...(trimmedContact ? { contactEmail: trimmedContact } : {}),
      context: formState.context,
      website: websiteRef.current?.value ?? "",
    };

    setIsSending(true);
    void fetch("/api/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
    })
      .then((response) => {
        if (!response.ok) throw new Error("feedback request failed");
        clearFeedbackSnapshot();
        setIsSuccess(true);
      })
      .catch(() => {
        setSubmitError("送信できませんでした。入力内容を確認して、もう一度お試しください。");
      })
      .finally(() => {
        setIsSending(false);
      });
  }

  function handleReturn(event: React.MouseEvent<HTMLAnchorElement>) {
    clearFeedbackSnapshot();
    if (!formState.fromEntry || typeof window === "undefined") return;
    event.preventDefault();
    window.history.back();
  }

  function handleSendAnother() {
    setIsSuccess(false);
    setCategory("");
    setMessage("");
    setErrors({});
    setSubmitError("");
    idempotencyKeyRef.current = null;
  }

  const messageLength = [...message].length;
  const header = (
    <header className="flex flex-col gap-2">
      <a
        href={formState.returnTo}
        onClick={handleReturn}
        className="inline-flex min-h-11 w-fit items-center rounded-lg px-3 text-sm font-medium text-muted-foreground underline-offset-4 outline-none hover:bg-muted hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        ← 戻る
      </a>
      <p className="px-1 text-xs font-semibold tracking-wide text-flag">AJOCC ラップビューア</p>
      <h1 className="px-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">ご意見・不具合を送る</h1>
      <p className="px-1 text-sm text-muted-foreground">気づいたことを気軽に送ってください（匿名で送れます）</p>
    </header>
  );

  if (isSuccess) {
    return (
      <div className="flex flex-col gap-5">
        {header}
        <section
          ref={successRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-3 rounded-2xl border border-good/30 bg-good-soft px-5 py-8 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-full bg-good text-2xl text-white">✓</span>
          <p className="font-medium text-ink">ご意見・不具合を送信しました。ご協力ありがとうございます。</p>
          <div className="mt-2 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <a
              href={formState.returnTo}
              onClick={handleReturn}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-flag px-4 text-sm font-medium text-white outline-none transition-colors hover:bg-flag/85 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              表示中の画面に戻る
            </a>
            <button
              type="button"
              onClick={handleSendAnother}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-ink outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              続けて送る
            </button>
          </div>
        </section>
      </div>
    );
  }

  const categoryDescribedBy = errors.category ? CATEGORY_ERROR_ID : undefined;
  const messageDescribedBy = errors.message ? `${MESSAGE_HINT_ID} ${MESSAGE_ERROR_ID}` : MESSAGE_HINT_ID;
  const contactDescribedBy = errors.contactEmail ? CONTACT_ERROR_ID : undefined;

  return (
    <div className="flex flex-col gap-5">
      {header}
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSending}
        className="flex flex-col gap-6 rounded-2xl border border-paper-line bg-card p-4 shadow-sm sm:p-6"
      >
        <div
          ref={errorSummaryRef}
          tabIndex={-1}
          role="alert"
          aria-live="polite"
          className={submitError ? "rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive outline-none focus-visible:ring-3 focus-visible:ring-ring/50" : "sr-only"}
        >
          {submitError}
        </div>

        <fieldset disabled={isSending} className="flex flex-col gap-6 disabled:opacity-75">
          <fieldset aria-describedby={categoryDescribedBy} className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold text-ink">どんな内容ですか？</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {getFeedbackCategoryOptions().map((option, index) => (
                <label
                  key={option.value}
                  className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-border bg-background px-3 py-2 text-center text-sm font-medium text-ink transition-colors hover:bg-muted has-[:checked]:border-flag has-[:checked]:bg-flag-soft has-[:checked]:text-flag has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
                >
                  <input
                    ref={index === 0 ? categoryRef : undefined}
                    type="radio"
                    name="category"
                    value={option.value}
                    required
                    checked={category === option.value}
                    onChange={() => setCategory(option.value)}
                    aria-invalid={Boolean(errors.category)}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </div>
            {errors.category && <p id={CATEGORY_ERROR_ID} className="text-sm text-destructive">{errors.category}</p>}
          </fieldset>

          <div className="flex flex-col gap-2">
            <label htmlFor="feedback-message" className="text-sm font-semibold text-ink">内容を教えてください。</label>
            <textarea
              ref={messageRef}
              id="feedback-message"
              name="message"
              required
              maxLength={4000}
              value={message}
              placeholder={getFeedbackMessagePlaceholder(category)}
              onChange={(event) => setMessage(event.target.value)}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={messageDescribedBy}
              className="min-h-36 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-base outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
            />
            <div className="flex items-start justify-between gap-3">
              <p id={MESSAGE_HINT_ID} className="text-xs text-muted-foreground">何をしようとして、何が起きたかを短く教えてください。</p>
              <p aria-hidden="true" className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{messageLength} / 4000</p>
            </div>
            {errors.message && <p id={MESSAGE_ERROR_ID} className="text-sm text-destructive">{errors.message}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="feedback-contact" className="text-sm font-semibold text-ink">返信が必要な場合の連絡先（任意）</label>
            <input
              ref={contactRef}
              id="feedback-contact"
              name="contactEmail"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="メールアドレス"
              value={contactEmail}
              onChange={(event) => setContactEmail(event.target.value)}
              aria-invalid={Boolean(errors.contactEmail)}
              aria-describedby={contactDescribedBy}
              className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
            />
            {errors.contactEmail && <p id={CONTACT_ERROR_ID} className="text-sm text-destructive">{errors.contactEmail}</p>}
          </div>

          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="feedback-website">Website</label>
            <input ref={websiteRef} id="feedback-website" name="website" tabIndex={-1} aria-hidden="true" autoComplete="off" defaultValue="" />
          </div>
        </fieldset>

        <details className="group rounded-lg bg-muted/60 px-3 py-1 text-sm">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="text-muted-foreground">ⓘ</span>
            一緒に送る情報
            <span aria-hidden="true" className="ml-auto text-muted-foreground transition-transform group-open:rotate-90">▸</span>
          </summary>
          <p className="pb-2 leading-relaxed text-muted-foreground">
            このフォームは匿名で送信できます。入力したカテゴリー・内容と、問題の確認に必要な表示中の画面状態（大会・カテゴリー・AJOCCコード・表示指標・比較設定・画面サイズ・ブラウザ種別・アプリ版）を送信します。返信が必要な場合のみ連絡先を入力してください。個人を追跡するID、Cookie、広告ID、スクリーンショットは送信しません。匿名送信は後から特定・削除できない場合があります。
          </p>
        </details>

        <button type="submit" disabled={isSending} className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-flag px-6 text-base font-semibold text-white outline-none transition-colors hover:bg-flag/85 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 sm:w-auto sm:self-end">
          {isSending ? "送信中…" : "送信する"}
        </button>
        <div aria-live="polite" className="sr-only">{isSending ? "送信中…" : submitError}</div>
      </form>
    </div>
  );
}
