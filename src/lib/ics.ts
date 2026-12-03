/** Daily reminder as an .ics file, created on the device. */
export function reminderIcs(time: string, url: string, now = new Date()) {
  const [h, m] = time.split(":");
  const d = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FocusAI//RU",
    "BEGIN:VEVENT",
    `UID:focusai-minutka-${d}@focusai`,
    `DTSTAMP:${d}T000000`,
    `DTSTART:${d}T${h}${m}00`,
    "DURATION:PT1M",
    "RRULE:FREQ=DAILY",
    "SUMMARY:FocusAI: Минутка",
    `DESCRIPTION:Как прошёл день? ${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function download(name: string, text: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
