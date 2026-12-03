import { Screen, InsightsTabs } from "@/components/ui";

export default function Page() {
  return (
    <Screen tab="insights">
      <h1 className="title">Моя инструкция</h1>
      <InsightsTabs active="discoveries" />
    </Screen>
  );
}
