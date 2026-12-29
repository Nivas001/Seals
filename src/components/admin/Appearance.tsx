import { Outlet } from "@tanstack/react-router";
import { createContext, useState, useEffect, useContext } from "react";
const defaults = { dark: false, wall: 0, opaque: false, intensity: 85 };
const Appearance = createContext({
  prefs: defaults,
  change: (_patch: Partial<typeof defaults>) => {},
});
export const useAppearance = () => useContext(Appearance);
export function Admin() {
  const [prefs, set] = useState(defaults);
  useEffect(() => {
    try {
      set({
        ...defaults,
        dark: localStorage.adminTheme === "dark",
        ...JSON.parse(localStorage.arkaAppearance || "{}"),
      });
    } catch {}
  }, []);
  function change(patch: Partial<typeof defaults>) {
    const next = { ...prefs, ...patch };
    set(next);
    try {
      localStorage.arkaAppearance = JSON.stringify(next);
    } catch {}
  }
  return (
    <Appearance.Provider value={{ prefs, change }}>
      <div
        className={
          "arka " +
          (prefs.dark ? "admin-theme night " : "") +
          (prefs.opaque ? "opaque " : "") +
          "wall" +
          prefs.wall
        }
      >
        <div className="wall" style={{ opacity: prefs.intensity / 100 }} />
        <Outlet />
      </div>
    </Appearance.Provider>
  );
}
