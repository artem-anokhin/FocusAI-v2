"use client";
import { useEffect, useState } from "react";
import { Card, Screen, TopBar } from "@/components/ui";
import { CrisisCard } from "@/components/CrisisCard";
import { useAppData } from "@/lib/hooks";
import { hasConsent, saveSettings } from "@/lib/db";

export default function Help() {
  const app = useAppData();
  const [contact, setContact] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load saved contact
    if (app.settings.psychologist) setContact(app.settings.psychologist);
  }, [app.settings.psychologist]);
  return (
    <Screen>
      <TopBar back="/me/" title="Помощь" />
      <CrisisCard calm />
      <Card>
        <h2>Психолог вуза</h2>
        <p>Во многих вузах есть бесплатный психолог. Контакт обычно знают в деканате или студенческом совете. Запиши его сюда, чтобы был под рукой.</p>
        <label htmlFor="psy" className="kicker mb-1 mt-3 block">
          Контакт (телефон, кабинет, ссылка)
        </label>
        <input id="psy" className="field" value={contact} onChange={(e) => setContact(e.target.value)} onBlur={async () => (await hasConsent()) && (await saveSettings({ psychologist: contact }))} />
        {/^\+?[\d\s()-]{5,}$/.test(contact) && (
          <a href={`tel:${contact.replace(/[^\d+]/g, "")}`} className="btn ghost small mt-2">
            Позвонить
          </a>
        )}
      </Card>
      <p className="note">FocusAI не заменяет специалиста и не является медицинской консультацией.</p>
    </Screen>
  );
}
