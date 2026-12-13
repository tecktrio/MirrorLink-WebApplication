import { fireEvent, render, screen } from "@testing-library/react";
import { GET_AVAILABLE_SITES } from "../../serverRequests/ServerRequests";
import { MemoryRouter } from "react-router-dom";
import SitePicker from "./SitePicker";

jest.mock("../../serverRequests/ServerRequests", () => ({
  GET_AVAILABLE_SITES: jest.fn(),
}));

test("shows all sites, marks the selected one, and offers site creation", async () => {
  const dialogPrototype = HTMLDialogElement.prototype;
  const originalShow = dialogPrototype.showModal;
  const originalClose = dialogPrototype.close;
  dialogPrototype.showModal = function () { this.setAttribute("open", ""); };
  dialogPrototype.close = function () { this.removeAttribute("open"); };
  const onSelect = jest.fn();
  const onAdd = jest.fn();
  const onClose = jest.fn();
  const sites = [{ _id: "a", site_name: "Office" }, { _id: "b", site_name: "Warehouse" }];
  GET_AVAILABLE_SITES.mockResolvedValue({ data: sites, limit_reached: false });

  const view = render(<MemoryRouter>
    <SitePicker loginKey="test" selectedId="a" onSelect={onSelect} onAdd={onAdd} onClose={onClose} />
  </MemoryRouter>);
  try {
    const current = await screen.findByRole("button", { name: "Office Selected" });
    expect(current.getAttribute("aria-current")).toBe("true");
    const next = screen.getByRole("button", { name: "Warehouse" });
    expect(next.hasAttribute("aria-current")).toBe(false);
    fireEvent.click(next);
    expect(onSelect).toHaveBeenCalledWith(sites[1]);
    fireEvent.click(screen.getByRole("button", { name: "Add Site" }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  } finally {
    view.unmount();
    dialogPrototype.showModal = originalShow;
    dialogPrototype.close = originalClose;
  }
});
