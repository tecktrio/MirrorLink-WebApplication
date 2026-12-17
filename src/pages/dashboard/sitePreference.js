function storageKey(username) {
  const account = username?.trim().toLowerCase();
  return account ? `screenpilot-selected-site:${account}` : "screenpilot-selected-site";
}

export function readPreferredSite(username) {
  try {
    return localStorage.getItem(storageKey(username));
  } catch {
    return null;
  }
}

export function rememberPreferredSite(username, siteId) {
  try {
    localStorage.setItem(storageKey(username), siteId);
  } catch {
    // Site switching still works when browser storage is unavailable.
  }
}

export function preferredSite(sites, activeId, savedId) {
  const find = id => id && sites.find(site => String(site._id) === id);
  const newest = sites.reduce((latest, site) => {
    const id = String(site._id);
    return /^[a-f\d]{24}$/i.test(id) && (!latest || id.toLowerCase() > String(latest._id).toLowerCase())
      ? site : latest;
  }, null);
  return find(activeId) || find(savedId) || newest || sites[0];
}
