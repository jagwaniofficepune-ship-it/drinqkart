import { useRef, useState } from "react";
import { supabase } from "../supabase";
import { makeOption, type Option } from "../services/tallyOptions";

type Props = {
  options: Option[] | null;
  editable: boolean;
  commit: (work: () => PromiseLike<{ error: any }>, message: string, onError?: (message: string) => void) => Promise<void>;
};

export default function TallyOptionMaster({ options, editable, commit }: Props) {
  const [editing, setEditing] = useState("");
  const [value, setValue] = useState("");
  const [warning, setWarning] = useState("");
  const [pendingRemoval, setPendingRemoval] = useState<Option | null>(null);
  const [blocked, setBlocked] = useState("");
  const [checking, setChecking] = useState(false);
  const confirmation = useRef<HTMLDialogElement>(null);

  const active = options?.filter(o => !o.is_deleted);
  const deleted = options?.filter(o => o.is_deleted) || [];

  async function removeEmpty(option: Option) {
    if (checking || !confirmation.current?.open) return;
    if (!Array.isArray(option.prior_names)) {
      setBlocked("Deletion is disabled until the empty-option database check is installed.");
      return;
    }
    setChecking(true);
    try {
      await commit(async () => {
        const { error, data } = await supabase.from("petty_cash_tally_options")
          .update({ is_deleted: true }).eq("name", option.name).eq("is_deleted", false).select("name");
        if (error) throw error;
        if (!data?.length) throw Error("No option changed. Refresh the list and check your access.");
        confirmation.current?.close();
        return { error: null };
      }, "Option deleted", setBlocked);
    } finally {
      setChecking(false);
    }
  }

  function change(option: Option, restore: boolean) {
    let next: Option | undefined;
    if (!restore) {
      try {
        next = makeOption(value, option.denom != null, option);
        if (options?.some(o => o !== option && o.name.toLowerCase() === next!.name.toLowerCase()))
          throw Error("This option already exists.");
        if (next.name === option.name) {
          setEditing("");
          return;
        }
      } catch (err: any) {
        setWarning(err.message);
        return;
      }
    }
    const replacement = next;
    void commit(async () => {
      const table = supabase.from("petty_cash_tally_options");
      const query = table.update(replacement ?? { is_deleted: false });
      const { error, data } = await query.eq("name", option.name).select("name");
      if (error) throw error;
      if (!data?.length) throw Error("No option changed. Refresh the list and check your access.");
      return { error: null };
    }, restore ? "Option restored" : "Option updated");
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-3 shadow-xs">
      <h3 className="text-base font-bold">Cash Tally Options</h3>
      <p className="mt-1 mb-3 text-xs text-gray-600">
        Built-in payment names also update report headings. Changing a denomination only affects new entries. Saved amounts stay unchanged.
      </p>
      {options && !options.some(o => o.source_key) && (
        <p className="mb-2 text-xs text-amber-800">Apply the tally master defaults migration to edit built-in options.</p>
      )}
      {!options ? <p role="alert">Could not load the shared options. Refresh to retry.</p>
        : !active?.length ? <p className="text-sm">No active options. Add one in Fill Tally Entry.</p>
        : <ul className="divide-y divide-gray-100">
          {active.map(option => (
            <li key={option.name} className="py-2">
              {editable && editing === option.name ? (
                <form onSubmit={e => { e.preventDefault(); change(option, false); }}>
                  <label className="block text-xs font-medium">
                    {option.denom == null ? "Payment name" : "Cash denomination in rupees"}
                    <input autoFocus required maxLength={40} value={value}
                      onChange={e => { setValue(e.target.value); setWarning(""); }}
                      className="my-1 block w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
                  </label>
                  {warning && <p role="alert" className="text-xs text-red-700">{warning}</p>}
                  <button type="submit" className="rounded-lg bg-[#2a5298] px-3 py-1.5 text-xs font-semibold text-white">Save</button>
                  <button type="button" className="ml-2 px-2 text-xs" onClick={() => setEditing("")}>Cancel</button>
                </form>
              ) : (
                <div className="flex items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 break-words">{option.name}
                    {option.source_key && <span className="ml-2 text-xs text-gray-500">
                      {option.source_key === "Expense" ? "Retail outflow" : "Built-in"}
                    </span>}
                  </span>
                  {editable && <>
                    <button type="button" className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800"
                      onClick={() => { setEditing(option.name); setValue(String(option.denom ?? option.name)); setWarning(""); }}>Edit</button>
                    <button type="button" className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                      onClick={() => {
                        setBlocked("");
                        setPendingRemoval(option);
                        confirmation.current?.showModal();
                      }}>Delete</button>
                  </>}
                </div>
              )}
            </li>
          ))}
        </ul>}
      {editable && deleted.length > 0 && (
        <details className="mt-3 border-t pt-2 text-xs">
          <summary className="cursor-pointer">Deleted options ({deleted.length})</summary>
          {deleted.map(o => (
            <div key={o.name} className="flex items-center justify-between gap-2 py-2">
              <span className="break-words">{o.name}</span>
              <button type="button" className="font-semibold text-blue-800"
                onClick={() => change(o, true)}>Restore</button>
            </div>
          ))}
        </details>
      )}
      {editable && (
        <dialog ref={confirmation} aria-labelledby="remove-option-title" aria-describedby="remove-option-details"
          onCancel={e => { if (checking) e.preventDefault(); }}
          onClose={() => setPendingRemoval(null)}
          className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-5 text-gray-900 shadow-xl backdrop:bg-slate-900/50">
          <h4 id="remove-option-title" className="text-base font-bold">Delete Cash Tally option?</h4>
          <p id="remove-option-details" className="mt-2 break-words text-sm leading-6 text-gray-600">
            <strong className="text-gray-900">{pendingRemoval?.name}</strong> can only be deleted if no tally or bank audit uses it, across all shops and dates.
          </p>
          {blocked && <p role="alert" className="mt-3 text-sm text-red-700">{blocked}</p>}
          <div className="mt-5 flex justify-end gap-2 text-sm font-semibold">
            <button type="button" className="rounded-lg border border-gray-300 px-4 py-2 hover:bg-gray-50"
              onClick={() => confirmation.current?.close()}>{blocked ? "Close" : "Cancel"}</button>
            {!blocked && <button type="button" disabled={!pendingRemoval || checking}
              className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
              onClick={() => pendingRemoval && void removeEmpty(pendingRemoval)}>
              {checking ? "Checking…" : "Check and delete"}
            </button>}
          </div>
        </dialog>
      )}
    </section>
  );
}
