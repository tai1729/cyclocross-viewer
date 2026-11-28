import { Button } from "@/components/ui/button";

interface FirstLapToggleProps {
  hidden: boolean;
  hiddenByDefault: boolean;
  onToggle: () => void;
}

export function FirstLapToggle({ hidden, hiddenByDefault, onToggle }: FirstLapToggleProps) {
  return (
    <div
      data-first-lap-toggle={hidden ? "hidden" : "shown"}
      className="mb-2 flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1"
    >
      {hidden ? (
        <p role="note" className="min-w-0 flex-1 break-words text-xs text-muted-foreground">
          1周目を非表示にしています。
          {hiddenByDefault ? "スタート位置の関係で、ほかの周と長さが大きく違うためです。" : ""}
        </p>
      ) : null}
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-pressed={!hidden}
        onClick={onToggle}
        className="pointer-coarse:min-h-11"
      >
        {hidden ? "1周目を表示" : "1周目を隠す"}
      </Button>
    </div>
  );
}
