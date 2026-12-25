import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { ClientRecord, DraftRecord, OfficeSettings } from '@/domain/types';
import {
  clearAllLocalData,
  DEFAULT_OFFICE_SETTINGS,
  deleteClient,
  deleteDraft,
  exportFullBackup,
  getOfficeSettings,
  importFullBackup,
  listClients,
  listDrafts,
  saveClient,
  saveDraft,
  saveOfficeSettings,
} from '@/store/db';
import { getTemplateById } from '@/lib/templates';
import { formatCiNumber, formatCiSeries, parseCnp } from '@/lib/cnp';
import { usePreferences } from '@/store/usePreferences';
import { DownloadIcon, FolderArchiveIcon } from '@/components/Icons';

type ArchiveTab = 'dosare' | 'clienti' | 'birou' | 'backup';

function emptyClient(): ClientRecord {
  return {
    id: crypto.randomUUID(),
    tipPersoana: 'fizica',
    numeComplet: '',
    cnp: '',
    serieCi: '',
    numarCi: '',
    emisDe: '',
    dataEmiterii: '',
    domiciliu: '',
    cetatenie: 'română',
    stareCivila: 'necăsătorit(ă)',
    cui: '',
    nrRegCom: '',
    reprezentantLegal: '',
    notite: '',
    updatedAt: new Date().toISOString(),
  };
}

export default function ArchivePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { notify } = usePreferences();

  const initialTab = (searchParams.get('tab') as ArchiveTab | null) ?? 'dosare';
  const [tab, setTab] = useState<ArchiveTab>(
    ['dosare', 'clienti', 'birou', 'backup'].includes(initialTab) ? initialTab : 'dosare',
  );

  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [office, setOffice] = useState<OfficeSettings>(DEFAULT_OFFICE_SETTINGS);
  const [search, setSearch] = useState('');
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const refreshAll = async () => {
    const [d, c, s] = await Promise.all([listDrafts(), listClients(), getOfficeSettings()]);
    setDrafts(d);
    setClients(c);
    setOffice(s);
  };

  useEffect(() => {
    void refreshAll();
  }, []);

  const switchTab = (next: ArchiveTab) => {
    setTab(next);
    setSearchParams({ tab: next }, { replace: true });
  };

  const filteredDrafts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return drafts;
    return drafts.filter(
      (d) =>
        d.titlu.toLowerCase().includes(q) ||
        d.form.nrDosar.toLowerCase().includes(q) ||
        d.form.parti.some((p) => p.numeComplet.toLowerCase().includes(q)),
    );
  }, [drafts, search]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.numeComplet.toLowerCase().includes(q) ||
        c.cnp.includes(q) ||
        c.cui.toLowerCase().includes(q),
    );
  }, [clients, search]);

  const handleDuplicateDraft = async (draft: DraftRecord) => {
    const now = new Date().toISOString();
    await saveDraft({
      ...draft,
      id: crypto.randomUUID(),
      titlu: `${draft.titlu} (Copie)`,
      createdAt: now,
      updatedAt: now,
    });
    await refreshAll();
    notify('Dosarul a fost duplicat.', 'info');
  };

  const handleDeleteDraft = async (id: string) => {
    await deleteDraft(id);
    await refreshAll();
    notify('Dosarul a fost șters din arhiva locală.', 'info');
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient || !editingClient.numeComplet.trim()) {
      notify('Introduceți numele complet al clientului.', 'error');
      return;
    }
    await saveClient({ ...editingClient, updatedAt: new Date().toISOString() });
    setEditingClient(null);
    await refreshAll();
    notify('Profilul clientului a fost salvat local.', 'success');
  };

  const handleDeleteClient = async (id: string) => {
    await deleteClient(id);
    await refreshAll();
    notify('Clientul a fost eliminat din arhivă.', 'info');
  };

  const handleSaveOffice = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveOfficeSettings(office);
    notify('Setările Biroului Individual Notarial au fost salvate și aplicate în antet.', 'success');
  };

  const handleExportBackup = async () => {
    const payload = await exportFullBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notariat-digital-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    notify('Backup-ul JSON complet a fost descărcat.', 'success');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const res = await importFullBackup(parsed);
      await refreshAll();
      notify(`Restaurare reușită: ${res.drafts} dosare și ${res.clients} clienți importați.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Fișier JSON invalid.', 'error');
    }
  };

  const handleClearData = async () => {
    if (!window.confirm('Sigur doriți să ștergeți toate dosarele și clienții salvați local? Setările biroului vor fi păstrate.')) {
      return;
    }
    await clearAllLocalData();
    await refreshAll();
    notify('Arhiva locală a fost golită.', 'info');
  };

  const cnpPreview = editingClient ? parseCnp(editingClient.cnp) : null;

  return (
    <div className="space-y-6">
      <header>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8C6625] dark:text-[#D4AF6A] mb-1">
          <FolderArchiveIcon className="w-4 h-4" />
          <span>Arhivă Locală IndexedDB (Dexie)</span>
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--text-ink)]">
          Dosare, Clienți &amp; Setări Birou
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Toate datele sunt stocate exclusiv în browserul biroului dumneavoastră, cu backup JSON la un click distanță.
        </p>
      </header>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
        {(
          [
            { id: 'dosare', label: `Dosare (${drafts.length})` },
            { id: 'clienti', label: `Clienți (${clients.length})` },
            { id: 'birou', label: 'Setări Birou Notarial' },
            { id: 'backup', label: 'Backup & Restaurare JSON' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => switchTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#0F2537] text-white dark:bg-[#D4AF6A] dark:text-[#0B1219]'
                : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Dosare */}
      {tab === 'dosare' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Caută dosar după titlu, număr sau numele părților..."
              className="legal-input sm:max-w-md"
            />
            <button type="button" onClick={() => navigate('/atelier')} className="btn-primary">
              + Act nou în Atelier
            </button>
          </div>

          {filteredDrafts.length === 0 ? (
            <div className="legal-card p-10 text-center space-y-2">
              <p className="font-serif text-lg font-bold">Nu există dosare salvate</p>
              <p className="text-sm text-[var(--text-muted)]">
                Proiectele salvate din Atelierul de redactare apar automat aici.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDrafts.map((d) => (
                <article key={d.id} className="legal-card p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--gold-soft)] text-[#7A5921] dark:text-[#E3C386]">
                        {getTemplateById(d.templateId).titluScurt}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        {new Date(d.updatedAt).toLocaleString('ro-RO')}
                      </span>
                    </div>
                    <h2 className="font-serif text-lg font-bold text-[var(--text-ink)]">{d.titlu}</h2>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Dosar nr. {d.form.nrDosar} · Încheiere nr. {d.form.nrIncheiere}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => navigate(`/atelier?draft=${d.id}`)}
                      className="btn-primary text-xs py-1.5"
                    >
                      Deschide în Atelier
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateDraft(d)}
                      className="btn-secondary text-xs py-1.5"
                    >
                      Duplică
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDraft(d.id)}
                      className="btn-secondary text-xs py-1.5 text-red-600 dark:text-red-400"
                    >
                      Șterge
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 2: Clienți */}
      {tab === 'clienti' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Caută client după nume, CNP sau CUI..."
              className="legal-input sm:max-w-md"
            />
            <button type="button" onClick={() => setEditingClient(emptyClient())} className="btn-primary">
              + Client nou
            </button>
          </div>

          {editingClient && (
            <form onSubmit={handleSaveClient} className="legal-card p-6 space-y-4 border-[var(--gold)]">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-bold">Profil client (arhivă locală)</h2>
                <button
                  type="button"
                  onClick={() => setEditingClient(null)}
                  className="text-xs text-[var(--text-muted)] hover:underline cursor-pointer"
                >
                  Anulează
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="legal-label">Tip persoană</label>
                  <select
                    value={editingClient.tipPersoana}
                    onChange={(e) =>
                      setEditingClient({
                        ...editingClient,
                        tipPersoana: e.target.value as 'fizica' | 'juridica',
                      })
                    }
                    className="legal-input"
                  >
                    <option value="fizica">Persoană fizică</option>
                    <option value="juridica">Persoană juridică</option>
                  </select>
                </div>
                <div>
                  <label className="legal-label">Nume complet / Denumire</label>
                  <input
                    type="text"
                    required
                    value={editingClient.numeComplet}
                    onChange={(e) => setEditingClient({ ...editingClient, numeComplet: e.target.value })}
                    className="legal-input"
                  />
                </div>
                {editingClient.tipPersoana === 'fizica' ? (
                  <>
                    <div>
                      <label className="legal-label">CNP</label>
                      <input
                        type="text"
                        maxLength={13}
                        value={editingClient.cnp}
                        onChange={(e) =>
                          setEditingClient({
                            ...editingClient,
                            cnp: e.target.value.replace(/\D/g, '').slice(0, 13),
                          })
                        }
                        className="legal-input font-mono"
                      />
                      {cnpPreview && !cnpPreview.empty && (
                        <p className={`text-xs mt-1 ${cnpPreview.valid ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                          {cnpPreview.valid
                            ? `✓ ${cnpPreview.sex} · ${cnpPreview.dataNasterii} · ${cnpPreview.judet}`
                            : cnpPreview.error}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="legal-label">Serie C.I.</label>
                        <input
                          type="text"
                          maxLength={2}
                          value={editingClient.serieCi}
                          onChange={(e) =>
                            setEditingClient({ ...editingClient, serieCi: formatCiSeries(e.target.value) })
                          }
                          className="legal-input uppercase font-mono"
                        />
                      </div>
                      <div>
                        <label className="legal-label">Număr C.I.</label>
                        <input
                          type="text"
                          maxLength={6}
                          value={editingClient.numarCi}
                          onChange={(e) =>
                            setEditingClient({ ...editingClient, numarCi: formatCiNumber(e.target.value) })
                          }
                          className="legal-input font-mono"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="legal-label">CUI</label>
                      <input
                        type="text"
                        value={editingClient.cui}
                        onChange={(e) => setEditingClient({ ...editingClient, cui: e.target.value })}
                        className="legal-input"
                      />
                    </div>
                    <div>
                      <label className="legal-label">Nr. Reg. Comerțului</label>
                      <input
                        type="text"
                        value={editingClient.nrRegCom}
                        onChange={(e) => setEditingClient({ ...editingClient, nrRegCom: e.target.value })}
                        className="legal-input"
                      />
                    </div>
                  </>
                )}
                <div className="sm:col-span-2">
                  <label className="legal-label">Domiciliu / Sediu</label>
                  <input
                    type="text"
                    value={editingClient.domiciliu}
                    onChange={(e) => setEditingClient({ ...editingClient, domiciliu: e.target.value })}
                    className="legal-input"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditingClient(null)} className="btn-secondary">
                  Renunță
                </button>
                <button type="submit" className="btn-primary">
                  Salvează client
                </button>
              </div>
            </form>
          )}

          {filteredClients.length === 0 ? (
            <div className="legal-card p-10 text-center space-y-2">
              <p className="font-serif text-lg font-bold">Arhiva de clienți este goală</p>
              <p className="text-sm text-[var(--text-muted)]">
                Adăugați clienți recurenți sau salvați-i direct din Atelier pentru a-i prelua într-un click în acte viitoare.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredClients.map((c) => (
                <article key={c.id} className="legal-card p-5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-serif font-bold text-base">{c.numeComplet}</h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        {c.tipPersoana === 'fizica'
                          ? `CNP: ${c.cnp || '—'} · C.I. ${c.serieCi || '—'} ${c.numarCi || ''}`
                          : `CUI: ${c.cui || '—'} · ${c.nrRegCom || ''}`}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                      {c.tipPersoana === 'fizica' ? 'PF' : 'PJ'}
                    </span>
                  </div>
                  {c.domiciliu && <p className="text-xs text-[var(--text-muted)]">{c.domiciliu}</p>}
                  <div className="flex gap-2 pt-2 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => setEditingClient(c)}
                      className="btn-secondary text-xs py-1"
                    >
                      Editează
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteClient(c.id)}
                      className="btn-secondary text-xs py-1 text-red-600 dark:text-red-400"
                    >
                      Șterge
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Office Settings */}
      {tab === 'birou' && (
        <form onSubmit={handleSaveOffice} className="legal-card p-6 max-w-3xl space-y-4">
          <h2 className="font-serif text-xl font-bold">Date Birou Individual Notarial (Antet A4)</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Aceste informații apar automat în antetul previzualizării A4, în exportul PDF/DOCX și în Încheierea de autentificare.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="legal-label">Denumire Birou Individual Notarial / SPN</label>
              <input
                type="text"
                value={office.birouNotarial}
                onChange={(e) => setOffice({ ...office, birouNotarial: e.target.value })}
                className="legal-input"
              />
            </div>
            <div>
              <label className="legal-label">Nume și prenume Notar Public</label>
              <input
                type="text"
                value={office.numeNotar}
                onChange={(e) => setOffice({ ...office, numeNotar: e.target.value })}
                className="legal-input"
              />
            </div>
            <div>
              <label className="legal-label">Camera Notarilor Publici</label>
              <input
                type="text"
                value={office.cameraNotarilor}
                onChange={(e) => setOffice({ ...office, cameraNotarilor: e.target.value })}
                className="legal-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="legal-label">Sediul biroului</label>
              <input
                type="text"
                value={office.sediu}
                onChange={(e) => setOffice({ ...office, sediu: e.target.value })}
                className="legal-input"
              />
            </div>
            <div>
              <label className="legal-label">Licență de funcționare</label>
              <input
                type="text"
                value={office.licenta}
                onChange={(e) => setOffice({ ...office, licenta: e.target.value })}
                className="legal-input"
              />
            </div>
            <div>
              <label className="legal-label">CUI / CIF</label>
              <input
                type="text"
                value={office.cui}
                onChange={(e) => setOffice({ ...office, cui: e.target.value })}
                className="legal-input"
              />
            </div>
            <div>
              <label className="legal-label">Număr curent încheiere de autentificare</label>
              <input
                type="number"
                min={1}
                value={office.nrIncheiereCurent}
                onChange={(e) =>
                  setOffice({ ...office, nrIncheiereCurent: Math.max(1, Number(e.target.value) || 1) })
                }
                className="legal-input"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={office.tvaPlatitor}
                  onChange={(e) => setOffice({ ...office, tvaPlatitor: e.target.checked })}
                  className="accent-[#0F2537]"
                />
                <span>Birou înregistrat în scopuri de TVA (21%)</span>
              </label>
            </div>
          </div>
          <div className="pt-2">
            <button type="submit" className="btn-primary">
              Salvează datele biroului
            </button>
          </div>
        </form>
      )}

      {/* Tab 4: JSON Backup & Restore */}
      {tab === 'backup' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
          <div className="legal-card p-6 space-y-3">
            <h2 className="font-serif text-lg font-bold">Export Backup JSON</h2>
            <p className="text-sm text-[var(--text-muted)]">
              Descarcă o copie completă a dosarelor, clienților și setărilor biroului într-un singur fișier JSON criptabil/arhivabil local.
            </p>
            <button type="button" onClick={handleExportBackup} className="btn-primary">
              <DownloadIcon className="w-4 h-4" />
              <span>Descarcă backup complet (.json)</span>
            </button>
          </div>

          <div className="legal-card p-6 space-y-3">
            <h2 className="font-serif text-lg font-bold">Restaurare din JSON</h2>
            <p className="text-sm text-[var(--text-muted)]">
              Încarcă un fișier de backup generat anterior pentru a restaura dosarele și clienții pe acest calculator sau pe o stație nouă.
            </p>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImportBackup}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="btn-secondary"
              >
                Importă fișier JSON
              </button>
              <button
                type="button"
                onClick={handleClearData}
                className="btn-secondary text-red-600 dark:text-red-400"
              >
                Golește arhiva locală
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
