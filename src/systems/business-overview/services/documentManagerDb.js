import { supabase } from '../../../lib/supabase';

// ============================================================================
// Helper: UUID Check
// ============================================================================
export const isUUID = (str) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str || '');

const documents = 'bis_doc_manager';
const categories = 'bis_doc_manager_categories';
const types = 'bis_doc_manager_types';
const shares = 'bis_doc_manager_shares';

async function checked(query) {
  const { data, error } = await query;
  if (error) throw error;
  if (data == null) throw new Error('Supabase did not return a result');
  return { data };
}

function list(table, column, ascending = false) {
  return checked(supabase.from(table).select('*').order(column, { ascending }));
}

export const fetchCategories = () => list(categories, 'name', true);
export const fetchDocumentTypes = () => list(types, 'name', true);
export const fetchDocuments = () => list(documents, 'created_at');
export const fetchShares = () => list(shares, 'shared_at');

async function saveMaster(table, id, payload) {
  const query = id
    ? supabase.from(table).update(payload).eq('id', id)
    : supabase.from(table).insert(payload);
  const { data } = await checked(query.select().single());
  return data;
}

export function saveCategory(category) {
  return saveMaster(categories, category.id, {
    name: category.name.trim(),
    prefix: category.prefix.trim().toUpperCase(),
    updated_at: new Date().toISOString()
  });
}

export function saveDocumentType(type) {
  return saveMaster(types, type.id, { name: type.name.trim() });
}

async function removeRows(table, ids) {
  const { data } = await checked(supabase.from(table).delete().in('id', ids).select('id'));
  if (data.length !== ids.length) throw new Error('Some records could not be removed. Refresh to check access.');
}

export const deleteCategory = id => removeRows(categories, [id]);
export const deleteDocumentType = id => removeRows(types, [id]);
export const deleteShareRecord = id => removeRows(shares, [id]);
export const deleteDocuments = ids => removeRows(documents, ids);

async function documentPayload(doc) {
  const files = (doc.existingFiles || []).filter(file => !doc.removedFileIds?.includes(file.id));
  for (const file of doc.newFiles || []) files.push(await uploadAttachment(file));
  return {
    name: doc.name.trim(),
    type_id: doc.typeId || null,
    type_name: doc.typeName || '',
    category_id: doc.categoryId || null,
    category_name: doc.categoryName || '',
    person_name: (doc.personName || '').trim(),
    financial_year: doc.financialYear ? Number(doc.financialYear) : null,
    needs_renewal: !!doc.needsRenewal,
    renewal_date: doc.needsRenewal && doc.renewalDate ? doc.renewalDate : null,
    files,
    updated_at: new Date().toISOString()
  };
}

export async function insertDocuments(entries, user) {
  const rows = [];
  for (const entry of entries) {
    const payload = await documentPayload(entry);
    rows.push({
      ...payload,
      serial: entry.serial || null,
      status: 'active',
      created_by: user?.user_name || user?.username || 'User',
      created_at: payload.updated_at
    });
  }
  const result = await checked(supabase.from(documents).insert(rows).select());
  if (result.data.length !== rows.length) throw new Error('Refresh to verify which documents were saved.');
  return result;
}

export async function updateDocument(id, entry) {
  const payload = await documentPayload(entry);
  return checked(supabase.from(documents).update(payload).eq('id', id).select().single());
}

export function renewDocument(id, date) {
  return checked(supabase.from(documents).update({
    needs_renewal: true,
    renewal_date: date,
    updated_at: new Date().toISOString()
  }).eq('id', id).select().single());
}

export async function logShares(shareRecords, currentUser) {
  const userName = currentUser?.user_name || currentUser?.username || 'User';
  const now = new Date().toISOString();

  const prepared = shareRecords.map(s => ({
    doc_id: isUUID(s.docId) ? s.docId : null,
    doc_name: s.docName || '',
    serial: s.serial || '',
    category_name: s.categoryName || '',
    person_name: s.personName || '',
    channel: s.channel || 'email',
    recipient: s.recipient || '',
    message: s.message || '',
    shared_by: userName,
    shared_at: now
  }));

  return checked(supabase.from(shares).insert(prepared).select());
}

const years = 'bis_doc_financial_years';

export async function fetchFinancialYears() {
  const [options, column] = await Promise.all([
    supabase.from(years).select('start_year').order('start_year', { ascending: false }),
    supabase.from(documents).select('financial_year').limit(0)
  ]);
  for (const { error } of [options, column]) {
    if (error && !['42703', '42P01', 'PGRST205'].includes(error.code)) throw error;
  }
  // Keep the document list readable while the migration is pending.
  if (options.error || column.error) return null;
  return options.data.map(row => row.start_year);
}

export async function addFinancialYear(startYear) {
  const { data } = await checked(supabase.from(years).insert({ start_year: startYear })
    .select('start_year').single());
  return data.start_year;
}

export async function updateFinancialYear(previousYear, startYear) {
  const { data } = await checked(supabase.from(years).update({ start_year: startYear })
    .eq('start_year', previousYear).select('start_year').single());
  return data.start_year;
}

export async function deleteFinancialYear(startYear) {
  await checked(supabase.from(years).delete().eq('start_year', startYear)
    .select('start_year').single());
}

// Earlier cloud uploads used a separate bucket with storagePath metadata.
const storage = file => supabase.storage.from(
  file?.storagePath && (!file.storageBucket || file.storageBucket === 'bis_doc_manager')
    ? 'bis_doc_manager'
    : 'business-documents'
);
const objectName = file => file.storagePath || file.path || file.id + '/' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

async function uploadAttachment(file) {
  const meta = {
    id: crypto.randomUUID(), name: file.name, size: file.size,
    mime: file.type || 'application/octet-stream', uploadedAt: new Date().toISOString(),
    cloud: true
  };
  meta.path = objectName(meta);
  const { error } = await storage().upload(meta.path, file);
  if (error) throw error;
  return meta;
}

export async function readAttachment(file) {
  const { data, error } = await storage(file).download(objectName(file));
  if (error || !data) throw new Error(file.cloud || file.storagePath
    ? 'Unable to load ' + file.name + '. Check storage access and try again.'
    : file.name + ' has no accessible cloud copy. Edit the document to reattach the original file.');
  return data;
}

export async function attachmentLink(file) {
  const { data, error } = await storage(file).createSignedUrl(objectName(file), 3600);
  if (error || !data?.signedUrl) throw new Error('Cannot share ' + file.name + '. Check storage access or reattach the file.');
  return data.signedUrl;
}
