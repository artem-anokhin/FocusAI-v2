/** Share a link (no accounts: everything is in the URL). Falls back to the clipboard. */
export async function shareLink(url: string, title: string): Promise<"shared" | "copied" | "failed"> {
  try {
    if (navigator.share) {
      await navigator.share({ url, title });
      return "shared";
    }
  } catch {
    /* cancelled → try the clipboard */
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
export const shareMsg = { shared: "Отправлено", copied: "Ссылка скопирована", failed: "Не получилось — скопируй адрес вручную" } as const;
