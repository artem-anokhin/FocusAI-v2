import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Chip, Radar, Segmented, TabBar } from "@/components/ui";

test("segmented is a radio group with arrows", async () => {
  function S() {
    const [v, setV] = useState<"a" | "b">("a");
    return <Segmented label="Выбор" value={v} onChange={setV} options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />;
  }
  render(<S />);
  const a = screen.getByRole("radio", { name: "A" });
  expect(a).toHaveAttribute("aria-checked", "true");
  a.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(screen.getByRole("radio", { name: "B" })).toHaveAttribute("aria-checked", "true");
});

test("chip toggles aria-pressed", () => {
  render(<Chip on onClick={() => {}}>x</Chip>);
  expect(screen.getByRole("button", { name: "x" })).toHaveAttribute("aria-pressed", "true");
});

test("radar labels values", () => {
  render(<Radar axes={[{ label: "Сон", value: 4 }, { label: "Учёба", value: 7 }, { label: "Отдых", value: 3 }]} />);
  expect(screen.getByRole("img")).toHaveAccessibleName("Радар: сон 4, учёба 7, отдых 3");
});

test("tab bar marks current tab", () => {
  render(<TabBar active="me" />);
  expect(screen.getByRole("link", { name: "Профиль" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Скажи" })).toBeInTheDocument();
});
