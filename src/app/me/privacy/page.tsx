import { Screen, TopBar } from "@/components/ui";

export default function Page() {
  return (
    <Screen>
      <TopBar back="/me/settings/" title="Приватность" />
    </Screen>
  );
}
