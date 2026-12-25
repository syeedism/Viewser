/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserShell } from './components/browser/BrowserShell';

export default function App() {
  return (
    <main className="w-screen h-screen overflow-hidden bg-slate-950">
      <BrowserShell />
    </main>
  );
}

