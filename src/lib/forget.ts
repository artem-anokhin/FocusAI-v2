/** Before «удалить всё»: also remove what the server holds for this phone. Best effort: offline must not block deleting. */
import { getBuddy, leaveGroup } from "./buddy";
import { getPilot, leavePilot } from "./pilot";
import { disableReminder, pushSupported } from "./push";

export async function forgetOnServer() {
  const [buddy, pilot] = await Promise.all([getBuddy(), getPilot()]);
  await Promise.allSettled([buddy && leaveGroup(buddy), pilot && leavePilot(pilot), pushSupported() && disableReminder()]);
}
