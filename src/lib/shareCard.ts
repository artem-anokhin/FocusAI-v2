/** A share picture without personal data: no name, no notes — only the week's game type and counts. */
export async function weekCardBlob(o: { type: string; count: number; focusMinutes: number }): Promise<Blob | null> {
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1350;
  const g = c.getContext("2d");
  if (!g) return null;
  const bg = g.createLinearGradient(0, 0, 0, 1350);
  bg.addColorStop(0, "#9DBDF5");
  bg.addColorStop(0.35, "#CDEFE0");
  bg.addColorStop(0.7, "#F3F6FA");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1080, 1350);
  const orb = g.createLinearGradient(390, 300, 690, 600);
  orb.addColorStop(0, "#DFF7E8");
  orb.addColorStop(1, "#4CC38A");
  g.fillStyle = orb;
  g.beginPath();
  g.roundRect(390, 260, 300, 300, 90);
  g.fill();
  g.textAlign = "center";
  g.fillStyle = "#2F6FE0";
  g.font = "800 40px Montserrat, sans-serif";
  g.fillText("МОЯ НЕДЕЛЯ · ИГРОВОЙ ТИП", 540, 680);
  g.fillStyle = "#14213D";
  g.font = "800 96px Montserrat, sans-serif";
  g.fillText(o.type, 540, 800);
  g.font = "700 54px Montserrat, sans-serif";
  g.fillText(`${o.count} из 7 дней с Минуткой`, 540, 930);
  if (o.focusMinutes) g.fillText(`${o.focusMinutes} минут тихого фокуса`, 540, 1010);
  g.fillStyle = "#475569";
  g.font = "600 40px Montserrat, sans-serif";
  g.fillText("FocusAI · Инструкция к себе. Минута в день", 540, 1250);
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}

export async function shareOrDownload(blob: Blob, name: string) {
  const file = new File([blob], name, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "Моя неделя в FocusAI" });
      return "shared";
    } catch {
      /* cancelled → fall through to download */
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return "downloaded";
}
