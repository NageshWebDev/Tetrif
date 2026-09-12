import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import './LegalDoc.css';
import './Overlay.css';

export type LegalKind = 'privacy' | 'terms';

type Props = {
  kind: LegalKind | null;
  onClose: () => void;
};

const UPDATED = '9 September 2026';
const OWNER = 'Nagesh Tomer';
const CONTACT = 'Replace with your contact email before public launch.';

const PRIVACY = {
  title: 'Privacy Policy',
  sections: [
    {
      heading: 'Who we are',
      body: `Tetrif is operated by ${OWNER}.`,
    },
    {
      heading: 'What we collect',
      body: 'We do not create accounts or ask for email or payment details. On your device we may store a display name (max 20 characters), an anonymous player id, high scores, and settings in browser local storage. When a game ends, we automatically store your display name, score, optional game mode details (grid size / Blitz), a timestamp, and that anonymous player id on our leaderboard service (Vercel Blob) if the score may qualify for the public board. We do not require a login.',
    },
    {
      heading: 'Leaderboard',
      body: 'The public leaderboard shows display name and score for up to the top 100 entries per calendar year, separately for Solid and Fluid modes. Finished runs are saved automatically with basic server checks; they are for casual play, not competitive guarantees. You can clear local profile data by clearing this site’s storage in your browser.',
    },
    {
      heading: 'Hosting logs',
      body: 'If the game or leaderboard is hosted on a platform (for example Vercel), that host may automatically log technical data such as IP address, browser type, and access times as part of normal server operation. We do not use that for advertising.',
    },
    {
      heading: 'Cookies and tracking',
      body: 'We do not use advertising or analytics cookies at this time. If analytics are added later, this policy will be updated.',
    },
    {
      heading: 'Children',
      body: 'Tetrif is a general-audience puzzle game. We do not knowingly collect personal information from children.',
    },
    {
      heading: 'Contact',
      body: CONTACT,
    },
  ],
};

const TERMS = {
  title: 'Terms of Use',
  sections: [
    {
      heading: 'Agreement',
      body: 'By playing Tetrif, you agree to these terms.',
    },
    {
      heading: 'Ownership',
      body: `Tetrif, including its name, code, visuals, text, and audio, is owned by ${OWNER}. All rights reserved.`,
    },
    {
      heading: 'License',
      body: 'You may play Tetrif for personal, non-commercial use. You may not, without written permission: copy, redistribute, or republish the game; use Tetrif assets, branding, or code commercially; or scrape, reverse engineer, or rebrand the game as your own product.',
    },
    {
      heading: 'Ideas vs expression',
      body: 'Gameplay concepts are not exclusive. These terms protect Tetrif’s specific implementation, branding, and assets — not the general idea of a falling-block or gravity puzzle.',
    },
    {
      heading: 'Disclaimer',
      body: 'Tetrif is provided “as is.” We make no warranties about uptime, scores, or fitness for a particular purpose. To the fullest extent allowed by law, we are not liable for indirect or consequential damages from use of the game.',
    },
    {
      heading: 'Affiliation',
      body: 'Tetrif is an independent game and is not affiliated with Tetris or The Tetris Company.',
    },
    {
      heading: 'Changes',
      body: 'We may update these terms. Continued use after updates means you accept the revised terms.',
    },
    {
      heading: 'Contact',
      body: CONTACT,
    },
  ],
};

export function LegalDoc({ kind, onClose }: Props) {
  useEffect(() => {
    if (!kind) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [kind, onClose]);

  if (!kind) return null;

  const doc = kind === 'privacy' ? PRIVACY : TERMS;

  return createPortal(
    <div
      className="gg-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gg-legal-title"
      onClick={onClose}
    >
      <div
        className="gg-overlay-card gg-legal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="gg-overlay-brand">TETRIF</div>
        <h2 id="gg-legal-title" className="gg-overlay-title">
          {doc.title}
        </h2>
        <p className="gg-legal-updated">Last updated: {UPDATED}</p>

        <div className="gg-legal-body">
          {doc.sections.map((section) => (
            <section key={section.heading} className="gg-legal-section">
              <h3>{section.heading}</h3>
              <p>{section.body}</p>
            </section>
          ))}
        </div>

        <button type="button" className="gg-overlay-btn" onClick={onClose}>
          CLOSE
        </button>
        <div className="gg-overlay-hint">ESC</div>
      </div>
    </div>,
    document.body,
  );
}
