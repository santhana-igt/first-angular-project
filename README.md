# First Angular Project

An Angular progressive web app with a Node.js production server. The app is a small offline-ready launch board for tracking work items, priorities, and progress.

## Features

- Angular standalone components.
- Progressive web app manifest and Angular service worker.
- Local task persistence with `localStorage`.
- Online/offline status and install prompt support.
- Node.js/Express server for serving the production build.

## Requirements

- Node.js 20 or newer.
- npm 10 or newer.

## Setup

```bash
npm install
```

## Development

```bash
npm start
```

Open <http://localhost:4200>.

## Production Build

```bash
npm run build
npm run serve
```

Open <http://localhost:3000>.

## Unit Tests

```bash
npm test
```

## Validate Project Files

```bash
npm run validate:pwa
```
