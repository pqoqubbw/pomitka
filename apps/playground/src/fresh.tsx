import { useState } from "react";

const PLANS = ["starter", "team", "enterprise"];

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
        a card, then answer it with &ldquo;it&rsquo;s fine&rdquo; or
        &ldquo;it&rsquo;s a bug&rdquo;.
      </p>

      <h2>media</h2>
      <div className="structure">
        <audio controls src="/podcast-episode-12.mp3" />
        <video controls height="120" src="/product-tour.mp4" width="220" />
      </div>

      <h2>instructions</h2>
      <div className="structure">
        <p>To continue, click the green button on the right.</p>
        <p>When you hear the beep, press the round icon.</p>
      </div>

      <h2>headings and labels</h2>
      <div className="structure">
        {PLANS.map((plan) => (
          <h3 key={plan}>features</h3>
        ))}
        <label>
          Label
          <input type="text" />
        </label>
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

      <h2>error message</h2>
      <div className="structure">
        <label htmlFor="work-email">work email</label>
        <input
          aria-describedby="work-email-error"
          aria-invalid="true"
          defaultValue="mira@"
          id="work-email"
          type="email"
        />
        <p id="work-email-error">Invalid</p>
      </div>
    </main>
  );
};

export { Fresh };
