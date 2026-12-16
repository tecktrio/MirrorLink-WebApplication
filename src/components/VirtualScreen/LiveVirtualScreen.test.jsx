import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import LiveVirtualScreen, { FullscreenTimelinePreview } from "./LiveVirtualScreen";

const items = [
  { _id: "one", content_title: "Lobby photo", preview_url: "/lobby.jpg" },
  { _id: "two", content_title: "Office photo", preview_url: "/office.jpg" },
];

test("shows the selected draft clip with no live mode or fullscreen controls", () => {
  render(<LiveVirtualScreen mirror={{ mirror_name: "Main TV" }} items={items} index={0}
    onSelect={() => {}} defaultDuration={5} timeslotId="default" />);

  expect(screen.getByRole("img", { name: "Lobby photo" })).toBeTruthy();
  expect(screen.queryByText("Main TV")).toBeNull();
  expect(screen.queryByRole("button", { name: /^(live|edit|fullscreen)$/i })).toBeNull();
  expect(screen.queryByTitle("Live screen broadcast")).toBeNull();
});

test("opens the draft fullscreen preview at the selected clip and starts playback", () => {
  const { showModal, close } = HTMLDialogElement.prototype;
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  function ToolbarPreview() {
    const [open, setOpen] = useState(false);
    return <FullscreenTimelinePreview items={items} index={1} defaultDuration={5}
      open={open} onOpenChange={setOpen} />;
  }

  try {
    render(<ToolbarPreview />);
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    const dialog = screen.getByRole("dialog", { name: "Fullscreen timeline preview" });
    expect(within(dialog).getByRole("img", { name: "Office photo" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Pause" })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Close preview" }));
    expect(screen.queryByRole("dialog", { name: "Fullscreen timeline preview" })).toBeNull();
  } finally {
    HTMLDialogElement.prototype.showModal = showModal;
    HTMLDialogElement.prototype.close = close;
  }
});
