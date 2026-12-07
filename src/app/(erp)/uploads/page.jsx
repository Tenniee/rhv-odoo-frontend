// frontend/src/app/(erp)/uploads/page.jsx
"use client";

import Link from "next/link";
import { AREAS } from "@/lib/imports";

export default function UploadsHome() {
  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Upload from a file</h1>
        <p className="home-date">A shortcut for adding many records at once. You can always add them one by one instead.</p>
      </header>
      <div className="tiles">
        {Object.entries(AREAS).map(([k, a]) => (
          <Link key={k} href={`/uploads/new?area=${k}`} className="tile">
            <span className="tile-icon" aria-hidden="true">
              📤
            </span>
            <span className="tile-title">{a.title}</span>
            <span className="tile-text">Upload a file for this area</span>
          </Link>
        ))}
        <Link href="/uploads/history" className="tile">
          <span className="tile-icon" aria-hidden="true">
            📜
          </span>
          <span className="tile-title">Earlier uploads</span>
          <span className="tile-text">See, check or undo files you uploaded before</span>
        </Link>
      </div>
    </main>
  );
}