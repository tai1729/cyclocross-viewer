export interface OfficialPositionParts {
  /** 先頭の順位の数字（無ければ null） */
  position: string | null;
  /** 順位の後ろの注記（"80%Out" など。無ければ null） */
  note: string | null;
}

/** 公式の順位表記（例: "11 (80%Out)"）を、順位の数字と注記に分ける。 */
export function splitOfficialPositionLabel(label: string): OfficialPositionParts {
  const trimmed = label.trim();
  const match = trimmed.match(/^(\d+)\s*(.*)$/u);
  if (!match) return { position: null, note: trimmed || null };
  const note = match[2]!.replace(/^[(（]\s*/u, "").replace(/\s*[)）]$/u, "").trim();
  return { position: match[1]!, note: note || null };
}
