# Spotify-unwrapped

Your listening stats for any period, not only at the end of the year. Everything stays in a local SQLite database (`data/`).

## Setup

1. Node 22.13 or newer, then `npm install`.
2. Copy `.env.example` to `.env` and set your Spotify client ID. No client secret is needed (the login uses PKCE).
3. In the [Spotify dashboard](https://developer.spotify.com/dashboard), open your app's settings and add this redirect URI exactly: `http://127.0.0.1:8888/callback`
4. `npm run dev`, then open http://127.0.0.1:8888

The app owner needs Spotify Premium (a Spotify rule for development-mode apps).

## Where the data comes from

- **Live sync**: every 5 minutes while the app is running. Spotify only exposes about the last 50 listens, so longer gaps lose listens. Durations are estimated as the full song length.
- **Import**: request "Extended streaming history" at https://www.spotify.com/account/privacy/, unzip it, and import the JSON files. It has exact durations, skips, shuffle and devices. Overlaps with live sync are merged. The one-year "Account data" export works too, with less detail.

A listen counts as a play from 30 seconds. Minutes count everything. Days follow this computer's time zone.

## Commands

`npm run dev` (development), `npm start` (build and run), `npm test`
