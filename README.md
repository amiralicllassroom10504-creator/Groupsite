# NEURA — New Era redesign update

## What changed in this update

- Added a responsive Sign In / Sign Up authentication panel based on the uploaded lamp-login video.
- The panel includes the desk lamp, warm golden beam and glow, floating light particles, dark glass form panel, username/email/password fields, yellow primary action, Google/GitHub buttons, tab switch, password visibility toggle, remember-me checkbox, forgot-password message, and terms checkbox.
- Sign Up includes full name, username, email, password, password confirmation, and terms acceptance.
- The lamp's warm amber/gold color treatment is scoped to the authentication panel; it does not recolor the NEURA / New Era site theme.
- Fixed the day/night walker state: after entering the well, the character stays hidden. When the theme switch is activated again, the character reappears at the well, returns to the starting point, and the light theme is restored.
- Added a standalone `auth.js` file so authentication-panel interactions stay separate from the site's existing `main.js` behavior.

## Files

- `index.html`
- `styles.css`
- `main.js`
- `auth.js`

## Important integration note

The Sign In and Sign Up screens are front-end UI only. Account creation, password verification/recovery, Google OAuth, and GitHub OAuth require a real authentication backend/provider and credentials. The forms perform browser-side validation and clearly report that the backend connection is not yet configured. Existing AI-news feed and newsletter behavior were not replaced.

## Checks performed

- JavaScript syntax check (`node --check`) for `main.js` and `auth.js`.
- HTML parser check.
- Browser-level authentication, OAuth, news-feed, and mobile interaction testing still requires a full runtime with the site's network services and backend.
