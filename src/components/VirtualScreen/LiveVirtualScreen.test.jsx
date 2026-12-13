import { fireEvent, render, screen } from "@testing-library/react";
import LiveVirtualScreen from "./LiveVirtualScreen";

test("embeds the selected screen's public viewer only while in Live mode", () => {
  const viewerUrl = "https://screen.example.com?mirror_id=screen-2";
  render(<LiveVirtualScreen viewerUrl={viewerUrl} items={[]} index={0}
    defaultDuration={5} timeslotId="default" />);

  expect(screen.getByTitle("Live screen broadcast").getAttribute("src")).toBe(viewerUrl);
  expect(screen.queryByRole("button", { name: "Play" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  expect(screen.queryByTitle("Live screen broadcast")).toBeNull();
  expect(screen.getByRole("button", { name: "Play" }).disabled).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: "Live" }));
  expect(screen.getByTitle("Live screen broadcast").getAttribute("src")).toBe(viewerUrl);
});
