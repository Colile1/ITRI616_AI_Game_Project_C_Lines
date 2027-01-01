// File: about-page.js
// Purpose: Show which version is running, and put it in the report forms.
// Author: Colile

const byId = (id) => document.getElementById(id);

async function main() {
  const { version, commit, date } = await apiCall("data/version.json");
  const name = commit ? `${version} (${commit})` : version;
  byId("version").textContent = `Version ${name}${date ? `, published on ${date}` : ""}.`;
  for (const link of document.querySelectorAll("a[data-report]")) {
    const url = new URL(link.href);
    url.searchParams.set("version", name);
    link.href = url.href;
  }
}

main().catch(() => { byId("version").textContent = "The version number did not load. Everything else works."; });
