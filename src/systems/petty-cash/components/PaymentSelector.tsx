import { useState } from "react";
import { makeOption, type Option } from "../services/tallyOptions";
import { supabase } from "../supabase";

type Props = {
  value: string;
  options: {key: string; label: string}[];
  onChange: (key: string) => void;
  onCreate: (option: Option) => void;
  loadError: boolean;
};

export default function PaymentSelector({ value, options, onChange, onCreate, loadError }: Props) {
  const [editing, setEditing] = useState(false);
  const [cash, setCash] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const style = "w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-md bg-white";
  function reset() {
    setInput("");
    setError("");
    setEditing(false);
  }
  async function create() {
    if (busy) return;
    setBusy(true);
    try {
      const option = makeOption(input, cash);
      const { error } = await supabase.from("petty_cash_tally_options").insert(option);
      if (error?.code === "23505") throw Error("This option already exists. Check active and deleted options in Masters.");
      if (error) throw error;
      onCreate(option);
      reset();
    } catch (err: any) {
      setError(err.message || "Could not add option.");
    } finally {
      setBusy(false);
    }
  }
  return <>
    <select aria-label="Denomination or payment" value={value} disabled={busy} className={style}
      onChange={e => {
        if (e.target.value === "+") setEditing(true);
        else { reset(); onChange(e.target.value); }
      }}>
      {!value && <option value="" disabled>No active options</option>}
      {options.map(opt => <option key={opt.key} value={opt.key}>{opt.label}</option>)}
      <option value="+">+ Add denomination or payment</option>
    </select>
    {loadError && <p className="text-xs text-amber-800" role="alert">Shared options unavailable. Reopen to retry.</p>}
    {editing && <fieldset disabled={busy} className="mt-2 rounded-lg bg-blue-50 p-2 space-y-2 text-xs">
      <legend className="font-semibold">New option for all counters</legend>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={cash}
          onChange={e => { setCash(e.target.checked); setInput(""); setError(""); }} />
        Count as a cash denomination
      </label>
      <label className="block">{cash ? "Value in rupees" : "Name shown in Cash Tally and Bank Audit"}
      <input autoFocus className={style} maxLength={40} value={input}
        inputMode={cash ? "numeric" : "text"} placeholder={cash ? "Enter denomination" : "Enter a name"}
        onChange={e => setInput(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Enter") { e.preventDefault(); void create(); }
          if (e.key === "Escape") { e.preventDefault(); reset(); }
        }} /></label>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button type="button" disabled={!input.trim() || busy} onClick={create}
        className="rounded bg-[#2a5298] text-white px-3 py-1.5 disabled:opacity-50">{busy ? "Adding…" : "Add option"}</button>
      <button type="button" onClick={reset} className="ml-3">Cancel</button>
    </fieldset>}
  </>;
}
