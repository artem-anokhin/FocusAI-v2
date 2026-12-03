import { Screen, InsightsTabs } from "@/components/ui";

export default function Page() {
  return (
    <Screen tab="insights">
      <h1 className="title">Инструкция</h1>
      <InsightsTabs active="library" />
    </Screen>
  );
}
