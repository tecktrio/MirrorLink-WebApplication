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

test("uses a thumbnail for a paused video and plays the lightweight copy", async () => {
  const play = jest.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  const pause = jest.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const getVideoPreview = jest.fn().mockResolvedValue({ state: "ready", url: "/lightweight.mp4" });
  const video = { _id: "video", content_title: "Training film", content_format: "mp4",
    preview_url: "/full.mp4", thumbnail_url: "/frame.jpg", duration: 5 };
  const onSelect = jest.fn();
  try {
    const { container } = render(<TimelinePreview items={[video, items[0]]} index={0} onSelect={onSelect}
      defaultDuration={5} getVideoPreview={getVideoPreview} />);
    expect(screen.getByAltText("Training film").getAttribute("src")).toBe("/frame.jpg");
    expect(container.querySelector("video")).toBeNull();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Play" })));
    expect(getVideoPreview).toHaveBeenCalledWith("video");
    const player = container.querySelector("video");
    expect(player.getAttribute("src")).toBe("/lightweight.mp4");
    onSelect.mockClear();
    player.currentTime = 6;
    fireEvent.timeUpdate(player);
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.ended(player);
    expect(onSelect).toHaveBeenCalledWith(1);
  } finally {
    play.mockRestore();
    pause.mockRestore();
  }
});
