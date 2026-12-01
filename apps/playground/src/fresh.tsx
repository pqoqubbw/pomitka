import { useState } from "react";

const ROWS = [
  ["march", "1,204", "312"],
  ["april", "1,388", "340"],
  ["may", "1,512", "377"],
];

const Fresh = () => {
  const [saved, setSaved] = useState(false);

  return (
    <main className="fresh">
      <h1>new checks</h1>
      <p>
        every block below plants one problem the new review rules look for. open
        a card, and if it looks fine, ignore it.
      </p>

      <h2>media</h2>
      <div className="structure">
        <audio controls src="/podcast-episode-12.mp3" />
        <video controls height="120" src="/product-tour.mp4" width="220" />
      </div>

      <h2>data table</h2>
      <table className="plain-table">
        <tbody>
          {ROWS.map(([month, views, signups]) => (
            <tr key={month}>
              <td>{month}</td>
              <td>{views}</td>
              <td>{signups}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>status message</h2>
      <div className="structure">
        <button
          onClick={() => {
            setSaved(true);
          }}
          type="button"
        >
          save draft
        </button>
        {saved ? <div role="status">draft saved</div> : null}
      </div>
    </main>
  );
};

export { Fresh };
