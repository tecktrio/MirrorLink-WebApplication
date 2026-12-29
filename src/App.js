// src/App.js
import React, { useContext, useEffect, useLayoutEffect } from "react";
import {
  BrowserRouter as Router,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import Loginpage from "./pages/loginpage/Loginpage";
import Registerpage from "./pages/registerpage/Registerpage";
import RegisterVerifyPage from "./pages/registerpage/RegisterVerifyPage";
import Contactpage from "./pages/contactpage/Contactpage";
import Sitelistingpage from "./pages/sitelistingpage/Sitelistingpage";
import Notfoundpage from "./pages/notfoundpage/Notfoundpage";
import Addsitepage from "./pages/addsitepage/Addsitepage";
import Addcontentpage from "./pages/addcontentpage/Addcontentpage";
import Dashboard from "./pages/dashboard/Dashboard";
import Aboutpage from "./pages/aboutpage/Aboutpage";
import { FormDataContextProvider } from "./Contexts/FormDataContexts";
import { DebugLevelContextProvider } from "./Contexts/DebugLevelContext";
import Copyright from "./components/copyright/Copyright";
import MirrorListing from "./pages/mirrorlinsting/MirrorLIsting";
import { GlobalContextProvider } from "./Contexts/GlobalContext";
import Addmirrorpage from "./pages/addmirrorpage/Addmirrorpage";
import Contentlistingpage from "./pages/contentlistingpage/Contentlistingpage";
import UpdateContentpage from "./pages/updatecontentpage/UpdateContentpage";
import ManageSites from "./pages/manage_sites/ManageSites";
import ManageContents from "./pages/manage_contents/ManageContents";
import TokensPage from "./pages/tokens/TokensPage";
import TokenScreenPage from "./pages/tokens/TokenScreenPage";
import ManageMirrors from "./pages/manage_mirrors/ManageMirrors";
import ManageAccounts from "./pages/manage_accounts/ManageAccounts";
import ManageClients from "./pages/manage_clients/ManageClients";
import ManageMenus from "./pages/manage_menus/ManageMenus";
import CustomMenuEditor from "./pages/manage_menus/CustomMenuEditor";
import QrCodes from "./pages/qr_codes/QrCodes";
import { CookieContextProvider } from "./Contexts/CookieContext";
import { AuthenticationContextWrapper } from "./Contexts/AuthenticationContext";
import Setup from "./pages/setup/Setup";
import Developing from "./pages/Developing/Developing";
import LandingPage from "./pages/landingpage/LandingPage";
import ApplicationsPage from "./pages/landingpage/ApplicationsPage";
import PricingPage from "./pages/pricingpage/PricingPage";
import SelectMirror from "./pages/SelectMirror/SelectMirror";
import SelectContent from "./pages/SelectContent/SelectContent";
import ResetPassword from "./pages/loginpage/ResetPassword";
import SubscriptionPage from "./pages/subscription/SubscriptionPage";
import PrivacyPolicyPage from "./pages/privacypolicy/PrivacyPolicyPage";
import Cookies from "js-cookie";
import { Navigate } from "react-router-dom";
import { ThemeContext } from "./Contexts/ThemeContext";

function ScreenTimelineRedirect() {
  const { screenId } = useParams();
  return <Navigate to={`/contentlist?screen=${encodeURIComponent(screenId)}`} replace />;
}

function AccountRequired({ children }) {
  const { pathname, search, hash } = useLocation();
  const next = new URLSearchParams({ next: pathname + search + hash });
  return Cookies.get("login_key") ? children : <Navigate to={`/login?${next}`} replace />;
}

// The video-led public pages opt into the full Safari viewport, including its
// exposed safe-area insets. Other routes keep their current viewport behavior.
function PublicVideoViewport() {
  const { pathname } = useLocation();
  const { theme } = useContext(ThemeContext);
  const edge = /^\/(?:login|register(?:\/verify)?|reset-password)?\/?$/i.test(pathname);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const viewport = document.querySelector('meta[name="viewport"]');
    root.toggleAttribute("data-public-video-edge", edge);
    viewport?.setAttribute("content", edge
      ? "width=device-width, initial-scale=1, viewport-fit=cover"
      : "width=device-width, initial-scale=1");
  }, [edge]);

  useEffect(() => {
    if (!edge) return;
    const meta = document.querySelector('meta[name="theme-color"]');
    // The artwork is intentionally dark in both themes. Match its fallback
    // instead of showing a contrasting strip while Safari loads the video.
    meta?.setAttribute("content", "#0b110e");
    return () => {
      meta?.setAttribute("content", document.documentElement.dataset.theme === "dark" ? "#0d1b2a" : "#ffffff");
    };
  }, [edge, theme]);

  return null;
}

function App() {

  return (
    <>
        <FormDataContextProvider>
          <CookieContextProvider>
              <>
                {/* <div className='mx-5 mt-5 mb-0 bg-white' onClick={() => window.location.href = "/#/dashboard"}>
                                    <img src='logo.png' className='h-20 p-0 m-0 ' />
                                    <p className='mx-1'><a >MirrorLink</a></p>

                                </div> */}
{/* 
                <section className="flex w-screen align-middle">
                  <div className="w-2/4 p-10"> */}
                    <GlobalContextProvider>
                      <DebugLevelContextProvider>
                        <Router>
                          <PublicVideoViewport />
                          <Routes>
                            <Route path="/applications" element={<ApplicationsPage />} />
                            <Route path="/login" element={<Loginpage />} />
                            <Route path="/reset-password" element={<ResetPassword />} />
                            <Route
                              path="/register"
                              element={<Registerpage />}
                            />
                            <Route path="/register/verify" element={<RegisterVerifyPage />} />
                            {/* <AuthenticationContextWrapper> */}
                              <Route path="/"  element={<Dashboard />}>

                                <Route index element={<LandingPage />} />
                                <Route path="/pricing" element={<PricingPage />} />
                                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                                <Route path="/subscription" element={<AccountRequired><SubscriptionPage /></AccountRequired>} />
                                <Route
                                  path="/contact"
                                  element={<Contactpage />}
                                />
                                <Route
                                  path="/setup"
                                  element={<AccountRequired><Setup /></AccountRequired>}
                                />
                                <Route path="/about" element={<Aboutpage />} />
                                <Route
                                  path="/manage_sites"
                                  element={<AccountRequired><ManageSites /></AccountRequired>}
                                />
                                <Route
                                  path="/manage_contents"
                                  element={<AccountRequired><ManageContents /></AccountRequired>}
                                />
                                <Route path="/broadcasters" element={<AccountRequired><ManageMirrors /></AccountRequired>} />
                                <Route path="/tokens" element={<AccountRequired><TokensPage /></AccountRequired>} />
                                <Route path="/tokens/:screenId" element={<AccountRequired><TokenScreenPage /></AccountRequired>} />
                                <Route path="/qr-codes/:folderId?/:section?" element={<AccountRequired><QrCodes /></AccountRequired>} />
                                <Route
                                  path="/manage_mirrors"
                                  element={<AccountRequired><ManageMirrors /></AccountRequired>}
                                />
                                <Route
                                  path="/manage_clients"
                                  element={<AccountRequired><ManageClients /></AccountRequired>}
                                />
                                <Route
                                  path="/manage_accounts"
                                  element={<AccountRequired><ManageAccounts /></AccountRequired>}
                                />
                                <Route
                                  path="/manage_menus"
                                  element={<AccountRequired><ManageMenus /></AccountRequired>}
                                />
                                <Route path="/custom-menu" element={<AccountRequired><CustomMenuEditor /></AccountRequired>} />
                                <Route path="/addmirror"
                                element={<AccountRequired><Addmirrorpage/></AccountRequired>}
                                />
                                <Route path="/addcontent"
                                element={<AccountRequired><Addcontentpage/></AccountRequired>}
                                />
                               
                               <Route path="/addsite"
                                element={<AccountRequired><Addsitepage/></AccountRequired>}
                                />
                                <Route path="/selectmirror" element={<AccountRequired><SelectMirror /></AccountRequired>} />
                                <Route path="/selectcontent" element={<AccountRequired><SelectContent /></AccountRequired>} />
                               
                                <Route
                                  path="/contentlist"
                                  element={<AccountRequired><Contentlistingpage /></AccountRequired>}
                                />
                                <Route path="/contentlist/:screenId/library" element={<AccountRequired><ScreenTimelineRedirect /></AccountRequired>} />
                                <Route
                                  path="/updatecontent"
                                  element={<AccountRequired><UpdateContentpage /></AccountRequired>}
                                />
                                <Route path="*" element={< Developing/>} />
                              </Route>
                            {/* </AuthenticationContextWrapper> */}

                            {/* 404 Not Found route */}
                            <Route element={<Notfoundpage />} />
                          </Routes>
                        </Router>
                      </DebugLevelContextProvider>
                    </GlobalContextProvider>
                    {/* <Copyright /> */}
                  {/* </div> */}

                  {/* <div>
                    <img src="sideimage1.png" className="w-screen" />
                  </div>
                </section> */}
              </>
          </CookieContextProvider>
        </FormDataContextProvider>
    </>
  );
}

export default App;
