import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import './LegalDoc.css';
import './Overlay.css';

export type LegalKind = 'privacy' | 'terms' | 'music';

type Props = {
  kind: LegalKind | null;
  onClose: () => void;
};

const UPDATED = '16 September 2026';
const OWNER = 'Nagesh Tomer';
const CONTACT_EMAIL = 'nst321888@gmail.com';
const CONTACT = `Questions or feedback: ${CONTACT_EMAIL}`;

const PRIVACY = {
  title: 'Privacy Policy',
  sections: [
    {
      heading: 'Who we are',
      body: `Tetrif is operated by ${OWNER}.`,
    },
    {
      heading: 'Supported devices',
      body: 'Tetrif is currently playable only on desktop and laptop computers with a keyboard. It is not available on mobile phones or tablets. On those devices the site shows a desktop-only notice; gameplay, scores, and leaderboard submissions are not offered there. Mobile and tablet play may be added later — this policy will be updated if that changes.',
    },
    {
      heading: 'What we collect',
      body: 'We do not create accounts or ask for email or payment details to play. On a supported (desktop / laptop) device we may store a display name (max 20 characters), an anonymous player id, high scores, and settings in browser local storage. When a game ends, we automatically store your display name, score, mode (Solid / Fluid), optional details (grid size / Blitz), a timestamp, and that anonymous player id on our leaderboard service (Vercel Blob) if the score may qualify for the public board. We do not require a login.',
    },
    {
      heading: 'Leaderboard',
      body: 'The public leaderboard shows display name, score, and date for up to the top 100 entries per calendar year, separately for Solid and Fluid modes. Finished runs are saved automatically with basic server checks; they are for casual play, not competitive guarantees. You can clear local profile data by clearing this site’s storage in your browser.',
    },
    {
      heading: 'Challenge links',
      body: 'If you use “Challenge a friend,” the share link includes a signed token with your display name, score, and mode so a friend sees a personal beat-this banner. Editing the link without a valid signature will not show the banner. That information is only as private as whoever you share the link with. Challenge links are optional — you can play without sharing.',
    },
    {
      heading: 'Feedback',
      body: `An optional “Send feedback” link on the landing page opens your email app to contact ${CONTACT_EMAIL}. Emailing us is voluntary and separate from playing or the leaderboard.`,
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
      body: 'By accessing or using Tetrif, you agree to these terms.',
    },
    {
      heading: 'Supported devices',
      body: 'Tetrif is currently available only on desktop and laptop computers that support keyboard play. It is not available on mobile phones or tablets. Visiting on a phone or tablet shows a notice only — you cannot start a run, submit scores, or use in-game features there until mobile and tablet support is released.',
    },
    {
      heading: 'Ownership',
      body: `Tetrif, including its name, code, visuals, text, and original sound effects, is owned by ${OWNER}. All rights reserved. Licensed third-party music is credited on the Music page and remains owned by its respective artists.`,
    },
    {
      heading: 'License',
      body: 'On a supported device, you may play Tetrif for personal, non-commercial use. You may not, without written permission: copy, redistribute, or republish the game; use Tetrif assets, branding, or code commercially; or scrape, reverse engineer, or rebrand the game as your own product.',
    },
    {
      heading: 'Leaderboard and sharing',
      body: 'Leaderboard scores and challenge links are for casual personal play on a supported desktop or laptop. Challenge links use a signed token so casual URL edits do not show a forged beat-this banner; they are not a competitive guarantee. Challenge links opened on a phone or tablet may show a beat-this banner, but play still requires a PC or laptop. Do not cheat, spam, or abuse the leaderboard or share features. We may remove entries or limit access if needed to keep play fair.',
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

const MUSIC = {
  title: 'Music',
  sections: [
    {
      heading: 'Third-party tracks',
      body: 'Gameplay sound effects in Tetrif are original. The two background loops are third-party tracks from the Free Music Archive, used under their stated licenses. You must keep this credit if you share or redistribute those recordings.',
    },
    {
      heading: 'Fluid mode',
      body: '“Neon Snap With Bright Punchy Groove” by Alex Morgan. Source: Free Music Archive. License: Creative Commons Attribution (CC BY). Personal and commercial use allowed, with credit to the song title, artist, source, and license.',
    },
    {
      heading: 'Solid mode',
      body: '“Onedaneira - Hidden Dimension” by SUB8ION. Source: Free Music Archive. License: Creative Commons Attribution-NonCommercial-NoDerivatives (CC BY-NC-ND). Personal use allowed. Not for video, YouTube, Instagram, Facebook, podcast, or other derivative works. Commercial use is not allowed.',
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

  const doc = kind === 'privacy' ? PRIVACY : kind === 'terms' ? TERMS : MUSIC;

  return createPortal(
    <div
      className="gg-overlay gg-neon-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gg-legal-title"
      onClick={onClose}
    >
      <div
        className="gg-overlay-card gg-neon-card gg-legal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="gg-neon-piece t" aria-hidden />
        <span className="gg-neon-piece o" aria-hidden />
        <span className="gg-neon-piece l" aria-hidden />
        <span className="gg-neon-piece s" aria-hidden />
        <div className="gg-overlay-brand">TETRIF</div>
        <h2 id="gg-legal-title" className="gg-overlay-title">
          {doc.title}
        </h2>
        <p className="gg-legal-updated">Last updated: {UPDATED}</p>

        <div className="gg-legal-body gg-theme-scroll">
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
