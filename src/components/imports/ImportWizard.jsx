// frontend/src/components/imports/ImportWizard.jsx
"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiDownload, apiFetch } from "@/lib/api";
import { AREAS, batchOf, errorsOf, fileSize, importStatus, previewOf, templatesFor } from "@/lib/imports";
import { humanize } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";

const STEPS = ["What", "File", "Check", "Confirm"];

function Steps({ step }) {
  return (
    <ol className="wizard-steps" aria-label={`Step ${step} of 4`}>
      {STEPS.map((s, i) => (
        <li key={s} className={i + 1 === step ? "wz-on" : i + 1 < step ? "wz-done" : ""} aria-current={i + 1 === step ? "step" : undefined}>
          <span className="wz-num">{i + 1 < step ? "✓" : i + 1}</span>
          <span className="wz-name">{s}</span>
        </li>
      ))}
    </ol>
  );
}

// The four-step upload wizard: choose what, choose the file, check it, confirm it.
export default function ImportWizard() {
  const area = useSearchParams().get("area");
  const templates = useGet("/imports/templates");
  const list = templatesFor(templates.data || [], area);

  const [step, setStep] = useState(1);
  const [type, setType] = useState("");
  const [file, setFile] = useState(null);
  const [batchId, setBatchId] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const input = useRef(null);

  const chosen = list.find((t) => t.type === type);

  function chooseFile(nextFile) {
    if (!nextFile) return;
    const extension = nextFile.name.split(".").pop()?.toLowerCase();
    if (!["csv", "xlsx", "xlsm"].includes(extension)) {
      setFile(null);
      setError("Please use an Excel (.xlsx) or CSV (.csv) file.");
      return;
    }
    setFile(nextFile);
    setError("");
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (checking) return;
    const dropped = event.dataTransfer.files;
    if (dropped.length !== 1) {
      setError("Please drop one file at a time.");
      return;
    }
    chooseFile(dropped[0]);
  }

  async function download() {
    setDownloading(true);
    setError("");
    try {
      await apiDownload(`/imports/templates/${encodeURIComponent(type)}/download`, `${type}-template.csv`);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  async function upload() {
    if (checking) return;
    if (!file) return setError("Please choose your file first.");
    setChecking(true);
    setError("");
    try {
      const form = new FormData();
      form.append("operation_type", type);
      form.append("file", file);
      const res = batchOf(await apiFetch("/imports", { method: "POST", body: form }));
      if (res.id == null) throw new Error("The file was sent but we did not get a reference back. Please try again.");
      setBatchId(res.id);
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  }

  return (
    <main className="page page-wide">
      <Link href="/uploads" className="back-link">
        <span aria-hidden="true">←</span> Upload from a file
      </Link>
      <h1 className="page-title">Upload from a file{area && AREAS[area] ? `: ${AREAS[area].title}` : ""}</h1>
      <Steps step={step} />

      {step === 1 && (
        <section className="card" aria-labelledby="w1">
          <h2 className="card-title" id="w1">
            Step 1. What are you uploading?
          </h2>
          <p className="card-text">Choose one. Then download the blank sheet, fill it in, and come back with it.</p>
          <Alert kind="error">{templates.error}</Alert>
          {templates.loading && !templates.data && <div className="skeleton" aria-hidden="true" />}
          {templates.data && list.length === 0 && <p className="card-text">No upload sheets are available right now.</p>}
          <div className="result-list">
            {list.map((t) => (
              <button
                key={t.type}
                type="button"
                className={`pick-card${t.type === type ? " pick-on" : ""}`}
                aria-pressed={t.type === type}
                onClick={() => setType(t.type)}
              >
                <span className="result-label">{t.label}</span>
                {t.text && <span className="result-type">{t.text}</span>}
              </button>
            ))}
          </div>
          <Alert kind="error">{error}</Alert>
          {type && (
            <div className="decision-buttons">
              <Button variant="secondary" onClick={download} loading={downloading} loadingText="Downloading…">
                Download the blank sheet
              </Button>
              <Button onClick={() => { setError(""); setStep(2); }}>I have my file. Next</Button>
            </div>
          )}
        </section>
      )}

      {step === 2 && (
        <section className="card" aria-labelledby="w2">
          <h2 className="card-title" id="w2">
            Step 2. Choose your file
          </h2>
          <p className="card-text">
            You are uploading: <strong>{chosen?.label || type}</strong>. Use the blank sheet you downloaded, so the columns are right.
          </p>
          <input
            ref={input}
            className="sr-only"
            id="import-file"
            type="file"
            accept=".csv,.xlsx,.xlsm,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel.sheet.macroEnabled.12"
            onChange={(e) => {
              chooseFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <label
            htmlFor="import-file"
            className={`import-dropzone${isDragging ? " import-dropzone-active" : ""}${file ? " import-dropzone-selected" : ""}`}
            onDragEnter={(e) => { e.preventDefault(); if (!checking) setIsDragging(true); }}
            onDragOver={(e) => { e.preventDefault(); if (!checking) setIsDragging(true); }}
            onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
            onDrop={handleDrop}
            aria-label="Drop one Excel or CSV file here, or choose a file"
          >
            <span className="import-dropzone-icon" aria-hidden="true">{file ? "✓" : "↑"}</span>
            <span className="import-dropzone-title">{file ? file.name : "Drop your file here"}</span>
            <span className="import-dropzone-help">{file ? `${fileSize(file.size)} · Choose another file` : "or choose a file from your device"}</span>
            {!file && <span className="btn btn-secondary file-pick">Choose a file</span>}
          </label>
          <p className="field-hint">Excel (.xlsx) or CSV (.csv). Upload one file at a time.</p>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button onClick={upload} disabled={!file} loading={checking} loadingText="Checking your file…">
              Check my file
            </Button>
            <Button variant="secondary" onClick={() => { setError(""); setStep(1); }} disabled={checking}>
              Go back
            </Button>
          </div>
        </section>
      )}

      {step >= 3 && batchId != null && (
        <Review
          id={batchId}
          step={step}
          setStep={setStep}
          area={area}
          onAgain={() => {
            setFile(null);
            setBatchId(null);
            setStep(2);
          }}
        />
      )}
    </main>
  );
}

function Review({ id, step, setStep, area, onAgain }) {
  const batch = useGet(`/imports/${id}`);
  const preview = useGet(`/imports/${id}/preview`);
  const errs = useGet(`/imports/${id}/errors`);
  const operationType = batch.data?.batch?.operation_type;
  const isFinanceUpload = operationType === "finance.revenue" || operationType === "finance.expenses";
  const financeCategories = useGet(isFinanceUpload ? `/imports/categories/${operationType}` : null);
  const [working, setWorking] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [categoryBusy, setCategoryBusy] = useState("");
  const [allCategory, setAllCategory] = useState("");
  const [rowCategories, setRowCategories] = useState({});
  const [rememberChoices, setRememberChoices] = useState(true);

  const b = batch.data ? batchOf(batch.data) : null;
  const pv = previewOf(preview.data);
  const errors = errorsOf(errs.data);
  const problems = Math.max(errors.length, b?.badRows ?? 0);
  const total = b?.totalRows ?? (pv.rows.length || null);
  const categoryMessage = "Choose an account category for this new transaction description.";
  const unmappedRows = isFinanceUpload ? pv.sourceRows.filter((r) => (r.validation_errors || []).includes(categoryMessage)) : [];
  const descriptionGroups = [...unmappedRows.reduce((groups, row) => {
    const description = String(row.raw_data?.description || "").trim();
    const key = description.toLowerCase().replace(/\s+/g, " ");
    if (!groups.has(key)) groups.set(key, { description, rowNumber: row.row_number, count: 0 });
    groups.get(key).count += 1;
    return groups;
  }, new Map()).values()];
  const categoryOptions = (financeCategories.data?.items || []).map((c) => ({
    id: c.category_key,
    label: `${humanize(c.category_key)} · ${c.account_code}`,
  }));

  async function downloadErrors() {
    setDownloading(true);
    setError("");
    try {
      await apiDownload(`/imports/${id}/errors/download`, `upload-${id}-problems.csv`);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  async function mapFinanceCategory(payload, busyKey) {
    if (categoryBusy) return;
    setCategoryBusy(busyKey);
    setError("");
    try {
      await apiFetch(`/imports/${id}/finance-category`, {
        method: "PUT",
        body: { ...payload, remember_for_future: rememberChoices },
      });
      await Promise.all([batch.reload(), preview.reload(), errs.reload()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setCategoryBusy("");
    }
  }

  // Confirm, then apply, unless the upload has to wait for a manager's approval.
  async function apply() {
    if (working) return;
    setWorking(true);
    setError("");
    try {
      let current = b;
      if (!confirmed) {
        current = batchOf(await apiFetch(`/imports/${id}/confirm`, { method: "POST" }));
        setConfirmed(true);
      }
      if (current?.waitingApproval) {
        setResult({ ...current, status: current.status || "pending_approval" });
      } else {
        const done = batchOf(await apiFetch(`/imports/${id}/process`, { method: "POST" }));
        setResult(done);
      }
      await batch.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }

  if (result) {
    const st = importStatus(result.status, result.waitingApproval);
    return (
      <section className="card" aria-labelledby="w4">
        <h2 className="card-title" id="w4">
          {st.stage === "approval" ? "Sent for approval" : st.stage === "done" ? "Done" : "Where it is up to"}
        </h2>
        <p>
          <span className={`status status-${st.tone}`}>{st.label}</span>
        </p>
        <Alert kind="success">{result.message || (st.stage === "done" ? "Your file has been applied." : "")}</Alert>
        {(result.nextAction || st.next) && <div className="next-step"><strong>What happens next:</strong> {result.nextAction || st.next}</div>}
        {isFinanceUpload && <p className="card-text">The reviewed batch was applied together. Its revenue and expense journals are posted; no row-by-row approval is needed.</p>}
        {operationType === "pharmacy.daily_dispensing" && <p className="card-text">Stock movements are recorded from the file. Any sales revenue still follows Finance’s review rules.</p>}
        <div className="decision-buttons">
          <Link href={`/uploads/${id}`} className="btn btn-primary">
            See what was created
          </Link>
          <Button variant="secondary" onClick={() => window.location.assign(area ? `/uploads/new?area=${area}` : "/uploads/new")}>
            Upload another file
          </Button>
        </div>
      </section>
    );
  }

  return (
    <>
      {step === 3 && (
        <section className="card" aria-labelledby="w3">
          <h2 className="card-title" id="w3">
            Step 3. Check what we found
          </h2>
          <Alert kind="error">{batch.error || preview.error}</Alert>
          {(batch.loading || preview.loading) && !preview.data && <div className="skeleton" aria-hidden="true" />}

          <div className="stats">
            {total != null && (
              <div className="stat stat-blue">
                <span className="stat-number">{total}</span>
                <span className="stat-label">Rows in your file</span>
              </div>
            )}
            <div className={`stat ${problems > 0 ? "stat-red" : "stat-blue"}`}>
              <span className="stat-number">{problems}</span>
              <span className="stat-label">{problems === 1 ? "Row with a problem" : "Rows with problems"}</span>
            </div>
          </div>

          {problems > 0 ? (
            <div className="next-step next-step-red">
              <strong>Some rows need attention.</strong> Nothing has been applied yet. Choose categories below or correct other row problems in the file.
            </div>
          ) : (
            <div className="next-step">
              <strong>No problems found.</strong> Look at the rows below. If they look right, go on to the last step.
            </div>
          )}

          {isFinanceUpload && descriptionGroups.length > 0 && (
            <section className="card" aria-labelledby="finance-category-review">
              <h3 className="card-title" id="finance-category-review">Choose categories for new descriptions</h3>
              <p className="card-text">We’ll remember each choice for the same description in future uploads. The category selects the account used when Finance posts these drafts.</p>
              {financeCategories.loading && !financeCategories.data && <div className="skeleton" aria-hidden="true" />}
              <Alert kind="error">{financeCategories.error}</Alert>
              {categoryOptions.length > 0 && (
                <>
                  <label className="check-row"><input type="checkbox" checked={rememberChoices} onChange={(e) => setRememberChoices(e.target.checked)} /> Remember these choices for future uploads</label>
                  <div className="form-grid">
                    <SelectField label="Use one category for all new descriptions" placeholder="Choose a category" options={categoryOptions} value={allCategory} onChange={(e) => setAllCategory(e.target.value)} />
                    <Button type="button" onClick={() => mapFinanceCategory({ category_key: allCategory, apply_to_all_unmapped: true }, "all")} disabled={!allCategory || !!categoryBusy} loading={categoryBusy === "all"} loadingText="Saving…">
                      Apply to all new descriptions
                    </Button>
                  </div>
                  <div className="review-lines">
                    {descriptionGroups.map((group) => (
                      <div className="mapping-row" key={group.description}>
                        <div><strong>{group.description || "Transaction without a description"}</strong><p className="field-hint">{group.count} matching row{group.count === 1 ? "" : "s"}</p></div>
                        <SelectField label={`Category for ${group.description || `row ${group.rowNumber}`}`} placeholder="Choose a category" options={categoryOptions} value={rowCategories[group.rowNumber] || ""} onChange={(e) => setRowCategories((old) => ({ ...old, [group.rowNumber]: e.target.value }))} />
                        <Button type="button" variant="secondary" onClick={() => mapFinanceCategory({ category_key: rowCategories[group.rowNumber], row_number: group.rowNumber }, String(group.rowNumber))} disabled={!rowCategories[group.rowNumber] || !!categoryBusy} loading={categoryBusy === String(group.rowNumber)} loadingText="Saving…">Use category</Button>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {!financeCategories.loading && financeCategories.data && categoryOptions.length === 0 && <p className="card-text">No mapped categories are ready for this upload. Ask a Finance administrator to finish Accounting setup.</p>}
            </section>
          )}

          {errors.length > 0 && (
            <>
              <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
                What needs fixing
              </h3>
              <ul className="review-lines">
                {errors.slice(0, 30).map((e) => (
                  <li key={e.key}>
                    <span className="result-label">{e.row != null ? `Row ${e.row}` : "Row"}{e.field ? `: ${e.field}` : ""}</span>
                    <span className="diff-flag">{e.message}</span>
                  </li>
                ))}
              </ul>
              {errors.length > 30 && <p className="card-text">Showing the first 30. Download them all below.</p>}
              <div>
                <Button variant="secondary" onClick={downloadErrors} loading={downloading} loadingText="Downloading…">
                  Download the rows with problems
                </Button>
              </div>
            </>
          )}

          {pv.rows.length > 0 && (
            <>
              <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
                What will be added
              </h3>
              <table className="compare">
                <thead>
                  <tr>
                    {pv.cols.map((c) => (
                      <th key={c}>{c.replace(/_/g, " ")}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pv.rows.slice(0, 10).map((r, i) => (
                    <tr key={i}>
                      {pv.cols.map((c, j) => (
                        <td key={c} data-label={c.replace(/_/g, " ")}>
                          {j === 0 ? <strong>{String(r[c] ?? "–")}</strong> : String(r[c] ?? "–")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {pv.rows.length > 10 && <p className="card-text">Showing the first 10 rows.</p>}
            </>
          )}

          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            {problems > 0 ? (
              <Button onClick={onAgain}>Choose the corrected file</Button>
            ) : (
              <Button onClick={() => setStep(4)} disabled={batch.loading || preview.loading}>
                Looks right. Next
              </Button>
            )}
            <Button variant="secondary" onClick={onAgain}>
              Choose a different file
            </Button>
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="card review-box" aria-labelledby="w4b">
          <h2 className="card-title" id="w4b">
            Step 4. Are you sure?
          </h2>
          <p className="card-text">
            {total != null ? `${total} row${total === 1 ? "" : "s"} from ` : ""}
            <strong>{b?.file || "your file"}</strong> will be applied together. Some uploads need a manager's approval first. If so, we will tell you.
          </p>
          {isFinanceUpload && <p className="card-text">Check the whole preview, then approve this upload once. All clean rows will be posted together with their accounting journals.</p>}
          {operationType === "pharmacy.daily_dispensing" && <p className="card-text">This confirms the dispensing batch. The system checks stock and records the related accounting entries.</p>}
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button onClick={apply} loading={working} loadingText="Applying…">
              {isFinanceUpload ? "Approve and post this batch" : "Yes, apply this file"}
            </Button>
            <Button variant="secondary" onClick={() => setStep(3)} disabled={working}>
              Go back
            </Button>
          </div>
        </section>
      )}
    </>
  );
}
