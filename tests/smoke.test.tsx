import { render, screen } from "@testing-library/react";
import Home from "@/app/page";

test("renders", () => {
  render(<Home />);
  expect(screen.getByText("FocusAI")).toBeInTheDocument();
});
