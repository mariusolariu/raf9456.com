import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders the lodge hero h1", () => {
  render(<App />);
  const heading = screen.getByRole("heading", { level: 1, name: /Royal Air Force/i });
  expect(heading).toBeInTheDocument();
});
