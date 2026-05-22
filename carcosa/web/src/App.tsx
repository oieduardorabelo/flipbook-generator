import { useEffect, useState } from "react";
import { Dashboard } from "./views/Dashboard";
import { NewProject } from "./views/NewProject";
import { ProjectView } from "./views/ProjectView";

type Route =
  | { name: "dashboard" }
  | { name: "new" }
  | { name: "project"; id: string };

function parse(hash: string): Route {
  const h = hash.replace(/^#\/?/, "");
  if (!h || h === "") return { name: "dashboard" };
  if (h === "new") return { name: "new" };
  const m = h.match(/^project\/([^/?#]+)/);
  if (m && m[1]) return { name: "project", id: m[1] };
  return { name: "dashboard" };
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parse(location.hash));
  useEffect(() => {
    const onHash = () => setRoute(parse(location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <a href="#/" className="brand">
          ▣ Carcosa Flipbooks
        </a>
        <nav>
          <a href="#/">Dashboard</a>
          <a href="#/new" className="primary">
            + New Project
          </a>
        </nav>
      </header>
      <main>
        {route.name === "dashboard" && <Dashboard />}
        {route.name === "new" && <NewProject />}
        {route.name === "project" && <ProjectView id={route.id} />}
      </main>
    </div>
  );
}
