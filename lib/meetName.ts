/** 表示用に大会名の表記をそろえる。元の名前は大会ページの見出しに残す。 */
export function formatMeetName(name: string): string {
  const tidy = name
    .replace(/[_\s]+/gu, " ")
    .trim()
    // 一覧にはシーズンが別に出るため、名前の中のシーズン表記は省く。
    .replace(/(^|\s)(シーズン\s?)?20\d{2}-(20)?\d{2}(シーズン)?(?=\s)\s*/u, "$1")
    .trim();
  return tidy || name;
}
