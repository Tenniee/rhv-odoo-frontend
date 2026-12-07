// frontend/src/lib/access.js
"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { ROUTE_RULES } from "@/config/access";

// Loads GET /auth/access once after sign-in. It says, for each permission, whether the person has it
// everywhere (a global role, like CEO or COO) or only in certain departments or locations.
// This mirrors the server's rule, so the screens only show what the person can really do.
// The server still checks every action: this only decides what to SHOW.

const AccessContext = createContext(null);

export function AccessProvider({ children }) {
  const [state, setState] = useState({ ready: false, isAdmin: false, perms: {}, employeeId: null, failed: false });

  useEffect(() => {
    let live = true;
    apiFetch("/auth/access")
      .then((res) => {
        if (!live) return;
        const perms = {};
        for (const p of res?.permissions ?? []) perms[p.code] = p.grants ?? [];
        setState({ ready: true, isAdmin: !!res?.is_admin, perms, employeeId: res?.employee_id ?? null, failed: false });
      })
      // If this cannot load we show everything rather than lock people out. The server still refuses what is not allowed.
      .catch(() => live && setState({ ready: true, isAdmin: false, perms: {}, employeeId: null, failed: true }));
    return () => {
      live = false;
    };
  }, []);

  // can("finance.manage")                      -> has it anywhere
  // can("stock_requests.approve", { departmentId })  -> has it for THAT department (or globally)
  const can = useCallback(
    (code, scope = {}) => {
      if (state.failed || state.isAdmin) return true;
      const grants = state.perms[code];
      if (!grants || grants.length === 0) return false;
      const { departmentId, locationId } = scope;
      // Without a target record, any grant is enough to show the screen or button.
      if (departmentId === undefined && locationId === undefined) return true;
      return grants.some(
        (g) =>
          (g.department_id == null || String(g.department_id) === String(departmentId)) &&
          (g.location_id == null || String(g.location_id) === String(locationId)),
      );
    },
    [state],
  );

  const canAny = useCallback((codes = [], scope) => codes.some((c) => can(c, scope)), [can]);

  const canOpen = useCallback(
    (path) => {
      const rule = ROUTE_RULES.find((r) => r.match.test(path));
      return !rule || canAny(rule.any);
    },
    [canAny],
  );

  const value = useMemo(() => ({ ...state, can, canAny, canOpen }), [state, can, canAny, canOpen]);
  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess() {
  const ctx = useContext(AccessContext);
  // Outside the provider (for example in a test) nothing is hidden.
  return ctx ?? { ready: true, isAdmin: true, can: () => true, canAny: () => true, canOpen: () => true };
}