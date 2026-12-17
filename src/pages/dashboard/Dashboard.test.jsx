import { useContext } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { CookieContext } from "../../Contexts/CookieContext";
import { ThemeProvider } from "../../Contexts/ThemeContext";
import { CHECK_PLAN, GET_AVAILABLE_SITES } from "../../serverRequests/ServerRequests";
import Dashboard from "./Dashboard";
import { rememberPreferredSite } from "./sitePreference";

jest.mock("../../serverRequests/ServerRequests", () => ({
  CHECK_PLAN: jest.fn(),
  GET_AVAILABLE_SITES: jest.fn(),
}));

const originalMatchMedia = window.matchMedia;
const originalShow = HTMLDialogElement.prototype.showModal;
const originalClose = HTMLDialogElement.prototype.close;

beforeEach(() => {
  localStorage.clear();
  window.matchMedia = () => ({ addEventListener() {}, removeEventListener() {} });
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
  CHECK_PLAN.mockResolvedValue({ plan: { name: "Free" } });
  GET_AVAILABLE_SITES.mockResolvedValue({ data: [{ _id: "lobby", site_name: "Lobby" }] });
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  HTMLDialogElement.prototype.showModal = originalShow;
  HTMLDialogElement.prototype.close = originalClose;
});

function mountDashboard(path, siteId) {
  const cookies = { login_key: "test", username: "owner@example.com", site_id: siteId };
  function Overview() {
    const { getCookie } = useContext(CookieContext);
    return <><h1>Site analytics</h1><p>{getCookie("site_id") || "No selection"}</p></>;
  }
  return render(
    <ThemeProvider><MemoryRouter initialEntries={[path]}>
      <CookieContext.Provider value={{
        getCookie: name => cookies[name],
        setCookie: (name, value) => { cookies[name] = value; },
        removeCookie: name => { delete cookies[name]; },
      }}>
        <Routes>
          <Route element={<Dashboard />}>
            <Route path="/setup" element={<Overview />} />
            <Route path="/tokens" element={<h1>Token screens</h1>} />
          </Route>
        </Routes>
      </CookieContext.Provider>
    </MemoryRouter></ThemeProvider>,
  );
}

function clickOverview(view) {
  const sidebar = within(view.container.querySelector(".ml-console-desktop-sidebar"));
  fireEvent.click(sidebar.getByRole("link", { name: "Site overview" }));
}

test("site overview opens directly when a site is selected", async () => {
  const view = mountDashboard("/tokens", "lobby");
  clickOverview(view);
  expect(await screen.findByRole("heading", { name: "Site analytics" })).toBeTruthy();
  expect(screen.queryByRole("dialog", { name: "Select a site" })).toBeNull();
});

test("accounts without sites see the picker and can reopen it from the overview link", async () => {
  GET_AVAILABLE_SITES.mockResolvedValue({ data: [] });
  const view = mountDashboard("/setup");
  const picker = await screen.findByRole("dialog", { name: "Select a site" });
  await waitFor(() => expect(within(picker).getByRole("button", { name: "Add Site" }).disabled).toBe(false));
  fireEvent.click(within(picker).getByRole("button", { name: "Close" }));
  clickOverview(view);
  expect(await screen.findByRole("dialog", { name: "Select a site" })).toBeTruthy();
});

const office = { _id: "675d4b000000000000000002", site_name: "Office" };
const lobby = { _id: "675d4b000000000000000001", site_name: "Lobby" };

test("defaults to the newest site when the saved site is missing from the account", async () => {
  rememberPreferredSite("owner@example.com", "removed-site");
  GET_AVAILABLE_SITES.mockResolvedValue({ data: [lobby, office] });
  mountDashboard("/setup");
  expect(await screen.findByText(office._id)).toBeTruthy();
  expect(screen.queryByRole("dialog", { name: "Select a site" })).toBeNull();
});

test("switches the overview without losing the sidebar and restores the choice on next login", async () => {
  GET_AVAILABLE_SITES.mockResolvedValue({ data: [lobby, office] });
  const view = mountDashboard("/setup");
  expect(await screen.findByText(office._id)).toBeTruthy();
  const sidebar = within(view.container.querySelector(".ml-console-desktop-sidebar"));
  fireEvent.click(sidebar.getByRole("button", { name: /Office Switch site/ }));
  const picker = await screen.findByRole("dialog", { name: "Select a site" });
  fireEvent.click(await within(picker).findByRole("button", { name: "Lobby" }));
  expect(await screen.findByText(lobby._id)).toBeTruthy();
  expect(sidebar.getByRole("button", { name: /Lobby Switch site/ })).toBeTruthy();
  expect(screen.queryByRole("dialog", { name: "Select a site" })).toBeNull();
  view.unmount();

  mountDashboard("/setup");
  expect(await screen.findByText(lobby._id)).toBeTruthy();
  expect(screen.queryByRole("dialog", { name: "Select a site" })).toBeNull();
});
