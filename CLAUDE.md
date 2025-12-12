# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Next.js 16.0.10 application using the App Router architecture with TypeScript and TailwindCSS 4. The project is named "Synapse" but according to the PRD in `doc/prd.md`, it's intended to be a "SurrealChat" application using SurrealDB for real-time chat functionality. Currently, it contains the default Next.js starter template.

## Development Commands

```bash
# Start development server (runs on http://localhost:3000)
npm run dev

# Build for production
npm run build

# Start production server
npm run start

# Run ESLint
npm run lint
```

## Code Architecture

### Project Structure
- **app/** - Next.js App Router directory containing all routes and layouts
  - `layout.tsx` - Root layout component with metadata and font configuration
  - `page.tsx` - Home page component (default Next.js starter)
  - `globals.css` - Global styles with TailwindCSS 4
- **public/** - Static assets (images, icons)
- **doc/** - Documentation including PRD and design tokens
  - `prd.md` - Product Requirements Document for SurrealChat
  - `design-tokens.json` - Design system tokens (colors, typography, spacing, etc.)

### Key Configuration Files
- `next.config.ts` - Next.js configuration (currently minimal)
- `tsconfig.json` - TypeScript configuration with Next.js plugins
- `eslint.config.mjs` - ESLint 9 configuration
- `postcss.config.mjs` - PostCSS configuration for TailwindCSS 4

### Styling System
The project uses **TailwindCSS 4** with the new `@import` syntax in `app/globals.css`. Design tokens are defined in `doc/design-tokens.json`:
- Primary color palette (indigo theme)
- Typography scales (Inter font family, Fira Code for monospace)
- Spacing, border radius, shadows, and animation timing
- Status colors (online/offline/away/busy)

### Fonts
The project uses **Geist** font family (Geist and Geist_Mono) from Vercel, loaded via `next/font/google` in `app/layout.tsx`.

### Dependencies
- **Core**: Next.js 16.0.10, React 19.2.1, TypeScript 5
- **Styling**: TailwindCSS 4, PostCSS
- **Linting**: ESLint 9 with eslint-config-next

## Important Notes

1. **Project State**: This is currently a vanilla Next.js starter template. The PRD in `doc/prd.md` describes a SurrealDB-based chat application that hasn't been implemented yet.

2. **TailwindCSS 4**: This project uses the latest TailwindCSS 4 which uses a different configuration approach. Styles are imported via `@import "tailwindcss"` and configured using `@theme inline` in CSS files.

3. **No Database Integration**: Despite the PRD mentioning SurrealDB, no database libraries are currently installed. The default Next.js template uses no database.

4. **App Router**: The project uses Next.js 13+ App Router architecture, not the older Pages Router.

5. **Dark Mode Support**: The layout includes basic dark mode support with CSS variables in `app/globals.css`.
