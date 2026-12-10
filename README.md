# AWS Community Day Dharan Check-in

Event participant management and check-in for AWS Community Day Dharan, organized by the AWS Student Builder Group at IOE Purwanchal Campus.

## Features

- Manage participants and import them in bulk from CSV.
- Provide participant QR passes and human-readable ticket IDs.
- Scan a QR code or enter a ticket ID to check in participants.
- Track the event, food, and goodies checkpoints. Event registration is required before food or goodies can be claimed.
- Sign in and manage the event dashboard.

## Requirements

- [Bun](https://bun.sh/) (the package manager used by this project).
- A [Convex](https://convex.dev/) deployment.

## Setup

1. Install dependencies:

   ```bash
   bun install
   ```

2. Configure a Convex deployment and its authentication using the [Convex Auth setup guide](https://labs.convex.dev/auth). Set these values in `.env.local`:

   ```dotenv
   NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
   NEXT_PUBLIC_SITE_URL=http://localhost:8096
   ```

   Use your deployment's Convex URL for `NEXT_PUBLIC_CONVEX_URL`. Set `NEXT_PUBLIC_SITE_URL` to the URL where the app is served; for local development, the default port is `8096`.

3. Start the Convex development deployment in one terminal:

   ```bash
   bunx convex dev
   ```

4. Start the app in another terminal:

   ```bash
   bun run dev
   ```

5. Open [http://localhost:8096](http://localhost:8096).

## Using the app

- Create an account at `/signup`, then sign in at `/signin`.
- Manage participants from the dashboard or `/participants`.
- Import participants at `/participants/upload`. CSV files require `name` and `email`; `institute`, `rsvp`, and `rsvpedOn` are optional. Rows with invalid or duplicate email addresses are skipped. When the RSVP column is omitted or empty, RSVP defaults to confirmed.
- Open `/scan` to choose the Event, Food, or Goodies desk and scan a participant QR code or enter their ticket ID. Participants must have confirmed their RSVP and check in at the Event desk before using the Food or Goodies desks.
- Participant ticket pages are available at `/ticket/[id]`.

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start the development server on port `8096`. |
| `bun run build` | Build the production app. |
| `bun run start` | Serve the production build. |
| `bun run lint` | Run ESLint. |
