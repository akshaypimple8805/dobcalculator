#!/usr/bin/env python3
"""Bespoke domain-specific legal and EEAT pages for DOBCalculator."""

ABOUT_HTML = """
<section class="dob-legal-banner">
  <h1>About DOBCalculator Studio</h1>
  <p>DOBCalculator (<code>dobcalculator.maharashtraboardsolutions.net</code>) is an independent client-side date of birth, chronological age, milestone, and tally utility built by <a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener">Akshay Pimple</a>. It solves everyday age lookups, leap-year calendar edge cases, exam cutoff checks, and pet human-year conversions directly inside browser memory without sending personal birth dates to remote servers.</p>
  <p><strong>Creator:</strong> <a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener">Akshay Pimple</a> | <a href="https://github.com/akshaypimple8805" target="_blank" rel="noopener">GitHub</a> &middot; <strong>Contact:</strong> <a href="mailto:marathijosh143@gmail.com">marathijosh143@gmail.com</a> &middot; <strong>Last updated:</strong> December 16, 2026</p>
</section>

<section class="dob-arch-grid">
  <div class="dob-arch-card">
    <h2>1. Verified Gregorian Leap-Year Arithmetic</h2>
    <p>Many legacy age calculators fail on February 29 birth dates by borrowing 28 days from February in non-leap target years instead of borrowing the true length of the month preceding the target date. DOBCalculator is regression-tested on leap-day cases such as February 29, 2000 and includes a Mar 1 vs Feb 28 celebration rule switch.</p>
  </div>
  <div class="dob-arch-card">
    <h2>2. Flexible Global Date Parsing</h2>
    <p>Instead of locking users into US-only MM/DD/YYYY dropdowns, our parser accepts DD/MM/YYYY, YYYY-MM-DD, MM/DD/YYYY, and month-name strings alongside a native calendar picker, with an instant DD/MM vs MM/DD disambiguation toggle.</p>
  </div>
  <div class="dob-arch-card">
    <h2>3. Seven Specialized Age &amp; Tally Tools</h2>
    <p>Alongside the main 1-second live age counter, the studio includes dedicated tools for Age Difference, Clinical Chronological Age, Birthday Countdown, Reverse Birth Year lookup, Exam Cutoff Eligibility, Veterinary Pet Age, and a Multi-Counter Tally Clicker.</p>
  </div>
  <div class="dob-arch-card">
    <h2>4. Local Privacy &amp; Editorial Transparency</h2>
    <p>All calculations and PNG share-card canvas renders run strictly in your local browser. The site is sustained free of charge through non-intrusive Google AdSense placements (<code>pub-9331729140178091</code>), and bug or translation corrections are reviewed within 24 to 48 hours.</p>
  </div>
</section>

<section class="legal-panel">
  <h2>Calendar &amp; Calculation Verification Matrix</h2>
  <p>Before each release, core engine functions in <code>assets/js/dob-engine.js</code> are checked using automated Node.js unit tests across leap centuries, grammar singularization (<code>1 day</code> vs <code>2 days</code>), milestone offsets, and veterinary weight curves.</p>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Engine Module</th><th>Verification Standard</th><th>Known Boundaries</th></tr>
      </thead>
      <tbody>
        <tr><td>Exact Age &amp; Live Counter</td><td>Gregorian month borrowing (<code>2000-02-29</code> on <code>2026-12-16</code> = <code>26y 9m 17d</code>)</td><td>Uses local device clock for live ticking seconds</td></tr>
        <tr><td>Flexible Date Parser</td><td>Validates real calendar days per month and leap year (rejects <code>2025-02-29</code>)</td><td>Requires user DD/MM vs MM/DD toggle when both numbers are 12 or under</td></tr>
        <tr><td>Exam Cutoff Checker</td><td>Exact comparison against Min/Max years on cutoff date</td><td>Always confirm official exam PDF birth-window clauses</td></tr>
        <tr><td>Pet Human-Year Curve</td><td>AVMA / AAHA weight-adjusted dog aging and feline maturation curve</td><td>Individual breed longevity varies with genetics and veterinary care</td></tr>
      </tbody>
    </table>
  </div>
</section>
"""

CONTACT_HTML = """
<section class="dob-legal-banner">
  <h1>Contact DOBCalculator Support</h1>
  <p>Spotted a calendar edge case, a translation improvement across any of our 74 languages, an exam cutoff suggestion, or a mobile layout issue? Email <a href="mailto:marathijosh143@gmail.com">marathijosh143@gmail.com</a> anytime. We assist users globally and reply within <strong>24 to 48 hours</strong>.</p>
  <p><strong>Last updated:</strong> December 16, 2026</p>
</section>

<div class="dob-contact-grid">
  <section class="legal-panel">
    <h2>Send Feedback or Report a Bug</h2>
    <form id="contact-form" class="contact-form">
      <div>
        <label class="field-label" for="cf-name">Your Name</label>
        <input id="cf-name" class="studio-input" type="text" required placeholder="Alex Morgan">
      </div>
      <div>
        <label class="field-label" for="cf-topic">Topic</label>
        <select id="cf-topic" class="studio-select">
          <option value="Calculation Bug">Date / Leap-Year Calculation Issue</option>
          <option value="Exam or Pet Tool">Exam Cutoff / Pet Age Suggestion</option>
          <option value="Translation Fix">Language Translation Correction</option>
          <option value="General Feedback">General Feedback</option>
        </select>
      </div>
      <div>
        <label class="field-label" for="cf-msg">Message (Avoid sending sensitive personal IDs)</label>
        <textarea id="cf-msg" class="studio-input" required placeholder="Include the tool URL, sample dates tested (e.g. 29/02/2000), and browser/device..."></textarea>
      </div>
      <button type="submit" class="btn-primary">Open Email Draft</button>
      <p id="cf-status" aria-live="polite" style="margin:0;font-size:0.86rem;color:var(--muted);"></p>
    </form>
  </section>

  <section class="legal-panel">
    <h2>Quick Bug-Report Checklist</h2>
    <p>Sharing these details helps us reproduce any date or display issue quickly:</p>
    <ul>
      <li><strong>Tool Page:</strong> Main DOB Calculator, Age Difference, Chronological Age, Birthday Countdown, Birth Year, Exam Age, Pet Age, or Number Counter.</li>
      <li><strong>Sample Dates Tested:</strong> Example non-personal dates such as <code>1995-08-15</code> or <code>2000-02-29</code> and Target Date.</li>
      <li><strong>Date Format Order:</strong> Whether DD/MM or MM/DD was active.</li>
      <li><strong>Device &amp; Browser:</strong> Example: Android Chrome, iPhone Safari, or Windows Edge.</li>
    </ul>
    <p><strong>Support Email:</strong> <a href="mailto:marathijosh143@gmail.com">marathijosh143@gmail.com</a></p>
    <button id="btn-copy-email" class="btn-secondary" type="button">Copy Support Email</button>
    <p id="copy-email-status" aria-live="polite" style="margin-top:8px;font-size:0.86rem;color:var(--teal);"></p>
  </section>
</div>
"""

PRIVACY_HTML = """
<section class="dob-legal-banner">
  <h1>Privacy Policy for DOBCalculator</h1>
  <p>DOBCalculator (<code>dobcalculator.maharashtraboardsolutions.net</code>) processes birth dates, target dates, optional birth times, pet ages, and shareable PNG cards strictly inside your local browser tab. We do not collect, log, or transmit entered birth dates to remote application servers. <strong>Last updated:</strong> December 16, 2026.</p>
</section>

<section class="dob-rights-tabs">
  <div class="dob-right-tile">
    <h2>GDPR / EEA &amp; UK Rights</h2>
    <p>Visitors in the EEA and UK have full rights to access, erase, or restrict personal data and manage advertising consent at any time. Because DOBCalculator never uploads birth dates to our servers, no server-side birth record exists.</p>
  </div>
  <div class="dob-right-tile">
    <h2>CCPA / CPRA (California)</h2>
    <p>California residents have the right to know what data categories are processed and to opt out of personalized cross-context advertising. DOBCalculator never sells user birth dates or tally logs.</p>
  </div>
  <div class="dob-right-tile">
    <h2>COPPA Children's Privacy</h2>
    <p>DOBCalculator is a general calendar and math utility not directed to children under age 13 and does not knowingly collect personal information from children under 13. Guardians may email <a href="mailto:marathijosh143@gmail.com">marathijosh143@gmail.com</a>.</p>
  </div>
</section>

<section class="legal-panel">
  <h2>Data Processing &amp; Local Storage Lifecycle</h2>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Data Item</th><th>Processing Location</th><th>Storage &amp; Network Policy</th></tr>
      </thead>
      <tbody>
        <tr><td>Dates of Birth &amp; Birth Times</td><td>In-memory JavaScript inside active browser tab</td><td>Zero network upload; cleared when you click Reset or close tab</td></tr>
        <tr><td>PNG Age Card Downloads</td><td>Local HTML5 <code>&lt;canvas&gt;</code> rendering in device RAM</td><td>Generated offline in your browser; saved only to your device downloads</td></tr>
        <tr><td>Tally Counters (<code>/number-counter/</code>)</td><td>Browser <code>localStorage</code> (<code>dob_tally_v1</code>)</td><td>Stored locally for convenience; removable anytime via Reset or browser settings</td></tr>
        <tr><td>Theme Selection (Day / Night)</td><td>Browser <code>localStorage</code> (<code>dob_theme_v1</code>)</td><td>Remembers light or dark appearance locally on your device</td></tr>
        <tr><td>Ad Partner Cookies</td><td>Google AdSense (<code>pub-9331729140178091</code>)</td><td>Managed under Google Advertising and Partner Sites policies below</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="legal-panel">
  <h2>Google AdSense &amp; Third-Party Cookies</h2>
  <p>To keep DOBCalculator free with no paywalls, this website displays advertisements served by Google AdSense (Publisher ID <code>pub-9331729140178091</code>). Third-party vendors, including Google, use cookies to serve ads based on a visitor's prior visits to this website or other websites across the internet.</p>
  <p>You can opt out of personalized advertising anytime through <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener">Google Ad Settings</a>, and inspect how Google uses information from sites that integrate its services at <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">Google Partner Sites Privacy Policy</a>.</p>
</section>
"""

DISCLAIMER_HTML = """
<section class="dob-legal-banner">
  <h1>Disclaimer</h1>
  <p><strong>Last updated:</strong> December 16, 2026</p>
  <div class="scope-callout">
    <p><strong>Informational Utility Scope:</strong> DOBCalculator provides client-side calendar, chronological age, countdown, exam cutoff, pet aging, and tally calculations on an "as is" basis for educational, planning, and informational purposes. Always confirm critical legal, medical, and recruitment deadlines against primary official documents.</p>
  </div>
</section>

<section class="legal-panel">
  <h2>Accuracy Boundaries &amp; Non-Affiliation Statement</h2>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Tool Area</th><th>What DOBCalculator Provides</th><th>User Verification Responsibility</th></tr>
      </thead>
      <tbody>
        <tr><td>Calendar &amp; Leap-Year Rules</td><td>Exact Gregorian calculation plus selectable Mar 1 vs Feb 28 non-leap rules</td><td>Verify local jurisdiction rules for legal age of majority on Feb 29 births</td></tr>
        <tr><td>Exam Cutoff Eligibility</td><td>Checks exact age against user-entered cutoff date and Min/Max years</td><td>Confirm exact inclusive birth-date clauses inside official UPSC, SSC, NDA, or school PDFs</td></tr>
        <tr><td>Clinical Chronological Age</td><td>Computes Y-M-D, total months, and decimal age from Birth Date &amp; Test Date</td><td>Clinicians must follow test-manual rounding instructions when scoring standardized norms</td></tr>
        <tr><td>Pet Human-Year Estimates</td><td>Applies AVMA/AAHA veterinary weight-class approximations for dogs and cats</td><td>Consult a licensed veterinarian for breed-specific nutrition and senior health guidance</td></tr>
        <tr><td>Non-Affiliation Clause</td><td>Independent web utility by Akshay Pimple</td><td>Not affiliated with, endorsed by, or connected to UPSC, SSC, NDA, AVMA, AAHA, Google, or any government body</td></tr>
      </tbody>
    </table>
  </div>
</section>
"""

TERMS_HTML = """
<section class="dob-legal-banner">
  <h1>Terms &amp; Conditions</h1>
  <p>By accessing or using <strong>DOBCalculator</strong> (<code>dobcalculator.maharashtraboardsolutions.net</code>), you agree to the usage terms below. <strong>Last updated:</strong> December 16, 2026.</p>
</section>

<div class="terms-matrix">
  <section class="terms-col is-allowed">
    <h2>Permitted Use</h2>
    <ul>
      <li>Use all age calculators, birthday timers, exam cutoff tools, pet age converters, and tally counters freely for personal, educational, clinical reference, or editorial workflows.</li>
      <li>Download PNG age cards and CSV/TXT tally exports with zero watermarks or attribution barriers.</li>
      <li>Link directly to any tool URL from school portals, study portals, or documentation.</li>
    </ul>
  </section>
  <section class="terms-col is-restricted">
    <h2>Prohibited Use</h2>
    <ul>
      <li>Do not deploy automated scrapers, denial-of-service scripts, or deceptive iframe wrappers around DOBCalculator pages.</li>
      <li>Do not mirror or republish our translated 74-language pages or bespoke editorial content as competing doorway clones.</li>
      <li>Do not misrepresent this independent site as an official government recruitment or medical portal.</li>
    </ul>
  </section>
</div>

<section class="legal-panel">
  <h2>Data Ownership, Liability &amp; Governing Law</h2>
  <p><strong>No Server Retention:</strong> All dates, ages, and counters entered in DOBCalculator remain strictly on your device. We assert no ownership over your exported PNG cards or CSV logs.</p>
  <p><strong>Limitation of Liability:</strong> To the maximum extent permitted by applicable law, DOBCalculator and its creator (<a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener">Akshay Pimple</a>) shall not be liable for any indirect, incidental, or consequential damages, missed exam applications, or decisions made from using these calculations.</p>
  <p><strong>Governing Law:</strong> These Terms &amp; Conditions are governed by and construed under the <strong>laws of India</strong>, without regard to conflict-of-law principles. For questions, contact <a href="mailto:marathijosh143@gmail.com">marathijosh143@gmail.com</a>.</p>
</section>
"""

LEGAL_PAGES = {
    "about": {
        "slug": "about",
        "title": "About DOBCalculator: Leap-Year Age Engine & Privacy",
        "description": "Learn how DOBCalculator computes exact chronological age, fixes Feb 29 leap-year bugs, parses global dates locally, and supports 74 languages.",
        "body": ABOUT_HTML,
    },
    "contact": {
        "slug": "contact",
        "title": "Contact DOBCalculator: Support & Feedback",
        "description": "Reach DOBCalculator support at marathijosh143@gmail.com for date calculation bug reports, exam cutoff feedback, or translation improvements within 24 to 48 hours.",
        "body": CONTACT_HTML,
    },
    "privacy-policy": {
        "slug": "privacy-policy",
        "title": "Privacy Policy | DOBCalculator Client-Side Age Studio",
        "description": "Read DOBCalculator's privacy policy covering zero-upload local date processing, browser storage, Google AdSense cookies, GDPR, CCPA, and COPPA.",
        "body": PRIVACY_HTML,
    },
    "disclaimer": {
        "slug": "disclaimer",
        "title": "Disclaimer | DOBCalculator Accuracy & Non-Affiliation",
        "description": "Read the DOBCalculator disclaimer covering Gregorian leap-year rules, exam cutoff notifications, clinical norms, pet age estimates, and non-affiliation.",
        "body": DISCLAIMER_HTML,
    },
    "terms": {
        "slug": "terms",
        "title": "Terms & Conditions | DOBCalculator Online Studio",
        "description": "Review permitted usage, local data ownership, limitation of liability, and governing law for DOBCalculator.",
        "body": TERMS_HTML,
    },
}
