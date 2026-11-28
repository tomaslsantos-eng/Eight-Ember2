/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export default function App() {
  const search = typeof window !== 'undefined' ? window.location.search : '';
  return (
    <main className="w-screen h-dvh bg-[#120F14] overflow-hidden">
      <iframe
        src={`/game/index.html${search}`}
        title="Eighth Ember — Ato I"
        className="w-full h-full border-0 block bg-[#120F14]"
        allow="autoplay"
      />
    </main>
  );
}
