import { useEffect, useState } from "react";
import { supabase } from "../supabase";
import { sourceVisible, type Option } from "./tallyOptions";

export function useTallyVisibility() {
  const [catalog, setCatalog] = useState<Option[] | null>(null);
  useEffect(() => {
    let current = true;
    supabase.from("petty_cash_tally_options").select("*").then(({ data, error }) => {
      if (current && !error) setCatalog(data);
    });
    return () => { current = false; };
  }, []);

  const show = (mode: string) => sourceVisible(catalog, mode);
  function exportRows(rows: any[][]) {
    if (!catalog || !rows.length) return rows;
    // Match the legacy column names only at export time. Internal calculations
    // still use the original worksheet positions.
    const keep = rows[0].map(header => {
      const key = String(header).toLowerCase();
      if (key === "expense") return show("Expense");
      if (key.includes("gpay")) return show("GPay");
      if (key.endsWith(" phonepe")) return show("PhonePe");
      if (key.endsWith(" paytm")) return show("Paytm");
      if (key.endsWith(" card")) return show("Card");
      const cash = /^(?:retail|ws) (\d+)$/.exec(key);
      if (!cash || !catalog.some(o => o.source_key)) return true;
      const legacy: Record<string, number> = {1500:500,2200:200,3100:100,450:50,520:20,610:10,71:1};
      const denom = legacy[cash[1]] ?? Number(cash[1]);
      return catalog.some(o => !o.is_deleted && o.denom === denom);
    });
    return rows.map(row => row.filter((_, i) => keep[i]));
  }
  return { show, exportRows };
}
