import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { CookieContext } from "../../Contexts/CookieContext";
import { ThemeProvider } from "../../Contexts/ThemeContext";
import { CHECK_PLAN, GET_AVAILABLE_SITES } from "../../serverRequests/ServerRequests";
import Dashboard from "./Dashboard";

jest.mock("../../serverRequests/ServerRequests", () => ({
  CHECK_PLAN: jest.fn(),
  GET_AVAILABLE_SITES: jest.fn(),
}));

const originalMatchMedia = window.matchMedia;
const originalShow = HTMLDialogElement.prototype.showModal;
const originalClose = HTMLDialogElement.prototype.close;

beforeEach(() => {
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
  return render(
    <ThemeProvider><MemoryRouter initialEntries={[path]}>
      <CookieContext.Provider value={{
        getCookie: name => ({ login_key: "test", site_id: siteId })[name],
        setCookie: jest.fn(),
        removeCookie: jest.fn(),
      }}>
        <Routes>
          <Route element={<Dashboard />}>
            <Route path="/setup" element={<h1>Site analytics</h1>} />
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

test("site overview opens the picker when no site is selected", async () => {
  const view = mountDashboard("/setup");
  const picker = await screen.findByRole("dialog", { name: "Select a site" });
  fireEvent.click(within(picker).getByRole("button", { name: "Close" }));
  clickOverview(view);
  expect(await screen.findByRole("dialog", { name: "Select a site" })).toBeTruthy();
});
