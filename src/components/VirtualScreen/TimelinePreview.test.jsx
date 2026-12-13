import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import TimelinePreview from "./TimelinePreview";

const items = [
  { _id: "first", content_title: "First slide", preview_url: "/first.jpg", duration: 2 },
  { _id: "disabled", content_title: "Disabled slide", preview_url: "/disabled.jpg", is_active: false },
  { _id: "third", content_title: "Third slide", preview_url: "/third.jpg" },
];

function Preview() {
  const [index, setIndex] = useState(0);
  return <TimelinePreview items={items} index={index} onSelect={setIndex} defaultDuration={5} />;
}

test("pausing preserves the selected slide and elapsed time, then skips disabled clips", () => {
  jest.useFakeTimers();
  try {
    const view = render(<Preview />);
    expect(screen.getByAltText("First slide")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => jest.advanceTimersByTime(1000));
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    act(() => jest.advanceTimersByTime(6000));
    expect(screen.getByAltText("First slide")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => jest.advanceTimersByTime(1100));
    expect(screen.getByAltText("Third slide")).toBeTruthy();
    view.unmount();
  } finally {
    jest.useRealTimers();
  }
});
