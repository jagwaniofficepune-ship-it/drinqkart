import { useRef, useState } from "react";
import { supabase } from "../supabase";
import { makeOption, type Option } from "../services/tallyOptions";

type Props = {
  options: Option[] | null;
  editable: boolean;
  commit: (work: () => PromiseLike<{ error: any }>, message: string) => Promise<void>;
};

export default function TallyOptionMaster({ options, editable, commit }: Props) {
  const [editing, setEditing] = useState("");
  const [value, setValue] = useState("");
  const [warning, setWarning] = useState("");
  const [pendingRemoval, setPendingRemoval] = useState<Option | null>(null);
  const confirmation = useRef<HTMLDialogElement>(null);

  function change(option: Option, remove: boolean) {
    let next: Option | undefined;
    if (!remove) {
      try {
        next = makeOption(value, option.denom != null);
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
      const query = replacement ? table.update(replacement) : table.delete();
      const { error, data } = await query.eq("name", option.name).select("name");
      if (error) throw error;
      if (!data?.length) throw Error("No option changed. Refresh the list and check your access.");
      return { error: null };
    }, remove ? "Option removed" : "Option updated");
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-3 shadow-xs">
      <h3 className="text-base font-bold">Cash Tally Options</h3>
      <p className="mt-1 mb-3 text-xs text-gray-600">
        Changes apply to future entries across all counters. Saved tallies and audits keep their original names and values.
      </p>
      {!options ? <p role="alert">Could not load the shared options. Refresh to retry.</p>
        : !options.length ? <p className="text-sm">No custom options yet. Add one in Fill Tally Entry.</p>
        : <ul className="divide-y divide-gray-100">
          {options.map(option => (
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
                  <span className="min-w-0 flex-1 break-words">{option.name}</span>
                  {editable && <>
                    <button type="button" className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800"
                      onClick={() => { setEditing(option.name); setValue(String(option.denom ?? option.name)); setWarning(""); }}>Edit</button>
                    <button type="button" className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                      onClick={() => {
                        setPendingRemoval(option);
                        confirmation.current?.showModal();
                      }}>Remove</button>
                  </>}
                </div>
              )}
            </li>
          ))}
        </ul>}
      {editable && (
        <dialog ref={confirmation} aria-labelledby="remove-option-title" aria-describedby="remove-option-details"
          onClose={() => setPendingRemoval(null)}
          className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-5 text-gray-900 shadow-xl backdrop:bg-slate-900/50">
          <h4 id="remove-option-title" className="text-base font-bold">Remove Cash Tally option?</h4>
          <p id="remove-option-details" className="mt-2 break-words text-sm leading-6 text-gray-600">
            <strong className="text-gray-900">{pendingRemoval?.name}</strong> will be removed from the dropdown
            for all counters. Saved tallies and bank audits will keep this entry.
          </p>
          <div className="mt-5 flex justify-end gap-2 text-sm font-semibold">
            <button type="button" className="rounded-lg border border-gray-300 px-4 py-2 hover:bg-gray-50"
              onClick={() => confirmation.current?.close()}>Cancel</button>
            <button type="button" disabled={!pendingRemoval}
              className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
              onClick={() => {
                if (!pendingRemoval || !confirmation.current?.open) return;
                confirmation.current.close();
                change(pendingRemoval, true);
              }}>Remove option</button>
          </div>
        </dialog>
      )}
    </section>
  );
}
