# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [v0.1.2] - 2026-04-29

### Added
- **Trace UI Synthesis Overlay**: Implemented a premium, high-fidelity loading state for Paper Synthesis with rotating rings, neural mapping progress indicators, and smooth Framer Motion transitions.

### Fixed
- **Assessment Page Build Errors**: Resolved critical 'Expected </, got jsx text' errors in `src/app/test/page.tsx` by correcting JSX nesting and unbalanced div tags.
- **Missing Return Statement**: Fixed a missing `return` in the assessment component that caused blank page rendering.
- **Layout Nesting**: Properly closed the fixed-sidebar flex container and main content regions.

### Changed
- **Synthesis Aesthetic**: Upgraded the loading overlay to a more professional "command-center" vibe, matching the user's provided reference.

## [v0.1.3] - 2026-04-29

### Added
- **Password Recovery Pipeline**: Implemented a complete Forgot Password flow including `ForgotPasswordPage` (request link) and `UpdatePasswordPage` (reset password).
- **System Identifier Display**: Added a "System Identifier" (UID) display in the Settings page and Sidebar for quick cryptographic identification.

### Changed
- **Brand Rebranding**: Officially migrated platform identity from "ExamBuddy" to **Scholarly Atelier** across all touchpoints (Landing, Auth, Settings, Dashboard).
- **Authentication UX**: Updated Login and Registration pages with a high-density "Command-Center" aesthetic, featuring fixed sidebars and glassmorphism.
- **Recovery Integration**: Linked the login flow with the new recovery portal for a seamless account restoration experience.

## [v0.1.5] - 2026-04-30

### Removed
- **Gemini AI SDK**: Uninstalled `@google/generative-ai` and deleted `src/lib/gemini.ts` to end dependency on Google's rate-limited API.
- **Provider Switching**: Eliminated complex fallback logic between Google and Groq; the system is now deterministic and optimized for Groq alone.
- **Redundant Variables**: Cleaned up `GEMINI_API_KEY` from all configuration files and application logic.

### Added
- **PDF Intelligence Layer**: Integrated `pdf-parse` for server-side text extraction. This allows high-reasoning text models (e.g., Llama 3.3 70B) to analyze structured examination papers without native multimodal support.
- **Connection Guardrails**: Implemented logic in `src/lib/groq.ts` to automatically detect and fix `baseURL` doubling (e.g., stripping `/openai/v1` if provided in `.env.local`).
- **Precision Rate Limiting**: Added an asynchronous `RateLimiter` that monitors both **RPM (Requests Per Minute)** and **TPM (Tokens Per Minute)** to stay within strict API tiers.
## [v0.1.7] - 2026-05-05

### Added
- **Strict CBSE Pattern Enforcement**: AI now strictly follows the 38-question, 80-mark structure for 180-minute tests.
- **Section E Integration**: Added Case-based questions (Section E) and Assertion-Reason logic (Section A) to all generated papers.
- **Validation Layer**: Implemented a post-generation audit that verifies question counts and marks distribution, triggering automatic retries if CBSE standards are not met.
- **Scaled Assessment Logic**: Dynamic scaling for shorter tests (30-120 mins) while maintaining the five-section (A-E) structural logic.
- **Enhanced Fallback Mechanism**: Bank-generated papers now include Section E and Assertion-Reason questions if the AI quota is exceeded.

### Fixed
- **Timer Mismatch**: Fixed a bug where 30/60/120 minute tests would default to 3-hour durations in the UI.
- **Section Rendering**: Updated test interface to correctly display and manage five sections (A-E).

## [v0.1.6] - 2026-05-05

### Added
- **Dynamic Test Generation**: Implemented a strict linkage between chapter selection, test duration (30-180m), and question paper complexity.
- **Proportional Scaling Logic**: Automated the scaling of sections and question counts based on time limits (e.g., 30m tests only include Sections A & B).
- **Validation Layer**: Added a server-side audit that verifies estimated solving time vs assigned time, triggering auto-regeneration on mismatches.
- **Time-Aware Fallback**: Upgraded the question bank fallback mechanism to respect dynamic time limits and scale assembly proportionally.

### Changed
- **Config UI Update**: The Test Config panel now dynamically displays the estimated test time and chapter scope count.
- **AI Prompt Hardening**: Injected strict "No-Default" instructions to prevent AI from generating 3-hour papers for short durations.
- **Backend Safeguards**: Implemented `actualTimeLimit` fallbacks to ensure system stability even if frontend parameters are missing.

### Fixed
- **Login Page TypeScript Error**: Removed invalid `size` prop from the recovery `Link` component in `src/app/login/page.tsx`.
- **Critical Syntax Errors:** Resolved unbalanced JSX tags in `test-config/page.tsx` (missing `</div>` and broken ternary logic).
- **Proxy/Auth Interference:** Fixed `/auth/callback` routing by excluding it from the `proxy.ts` matcher.
- **Terminal Spam:** Removed verbose `console.log` statements from `src/proxy.ts`.
- **Independent Scrolling:** Fixed "double scroll" issues by implementing `h-screen overflow-hidden` and `overflow-y-auto`.
- **Gemini Reliability:** Implemented `generateWithFallback` in `src/lib/gemini.ts`.

### Changed
- **Command Center UI Refactor:** Overhauled `test-config/page.tsx` and `test/page.tsx` for maximum information density. Reduced padding (p-12 to p-8), scaled typography (text-lg to text-base), and compacted cards to fit more content above the fold.
- **Adaptive Sidebars:** Updated sidebars to be `flex-shrink-0` with independent `overflow-y-auto`, preventing them from being pushed out of view or flowing out of their cards.
- **High-Density Assessment:** Refined the test paper UI to look more like a professional examination dossier, reducing vertical white space between questions.

## [v0.1.5] - 2026-04-30

### Removed
- **Gemini AI SDK**: Uninstalled `@google/generative-ai` and deleted `src/lib/gemini.ts` to end dependency on Google's rate-limited API.
- **Provider Switching**: Eliminated complex fallback logic between Google and Groq; the system is now deterministic and optimized for Groq alone.
- **Redundant Variables**: Cleaned up `GEMINI_API_KEY` from all configuration files and application logic.

### Added
- **PDF Intelligence Layer**: Integrated `pdf-parse` for server-side text extraction. This allows high-reasoning text models (e.g., Llama 3.3 70B) to analyze structured examination papers without native multimodal support.
- **Connection Guardrails**: Implemented logic in `src/lib/groq.ts` to automatically detect and fix `baseURL` doubling (e.g., stripping `/openai/v1` if provided in `.env.local`).
- **Precision Rate Limiting**: Added an asynchronous `RateLimiter` that monitors both **RPM (Requests Per Minute)** and **TPM (Tokens Per Minute)** to stay within strict API tiers.
- **Task-Based Orchestration**: Added a task-based model selector in `generateWithGroq` that routes requests to specific tiers (REASONING, VISION, FAST, SAFETY).
- **Security Safeguards**: Integrated `openai/gpt-oss-safeguard-20b` as a dedicated content moderation layer.

### Changed
- **Model Stability Tuning**: Re-prioritized `llama-3.3-70b-versatile` as the primary reasoning model to ensure 100% availability on native Groq infrastructure.
- **Centralized AI Hub**: Consolidated all generation logic into `src/lib/ai.ts` with a standardized `safeJsonParse` utility that handles AI markdown blocks.
- **Environment Schema**: Updated `.env.example` to focus exclusively on Groq configuration.

### 🛠️ Troubleshooting & Debugging
- **Invalid API Key**: If `INVALID_GROQ_KEY` is encountered, verify that the key in `.env.local` starts with `gsk_` and has been recently generated at [console.groq.com](https://console.groq.com/keys).
- **404 Unknown URL**: This usually indicates a double path in the API endpoint. Ensure `GROQ_BASE_URL` is set to `https://api.groq.com` or left blank (the SDK handles this automatically).
- **Rate Limit (429)**: The system now includes an automatic 2-second wait and model-cycle if rate limits are hit. Check terminal logs for `[Groq RateLimiter]` warnings to monitor usage.
- **JSON Parse Errors**: Use `safeJsonParse` for all AI outputs; it automatically strips ` ```json ` markers which frequently cause standard `JSON.parse` to fail.

## [v0.1.3] - 2026-04-29

### Added
- **Password Recovery Pipeline**: Implemented a complete Forgot Password flow including `ForgotPasswordPage` (request link) and `UpdatePasswordPage` (reset password).
- **System Identifier Display**: Added a "System Identifier" (UID) display in the Settings page and Sidebar for quick cryptographic identification.

### Changed
- **Brand Rebranding**: Officially migrated platform identity from "ExamBuddy" to **Scholarly Atelier** across all touchpoints (Landing, Auth, Settings, Dashboard).
- **Authentication UX**: Updated Login and Registration pages with a high-density "Command-Center" aesthetic, featuring fixed sidebars and glassmorphism.
- **Recovery Integration**: Linked the login flow with the new recovery portal for a seamless account restoration experience.

## [v0.1.2] - 2026-04-29

### Added
- **Trace UI Synthesis Overlay**: Implemented a premium, high-fidelity loading state for Paper Synthesis with rotating rings, neural mapping progress indicators, and smooth Framer Motion transitions.

### Fixed
- **Assessment Page Build Errors**: Resolved critical 'Expected </, got jsx text' errors in `src/app/test/page.tsx` by correcting JSX nesting and unbalanced div tags.
- **Missing Return Statement**: Fixed a missing `return` in the assessment component that caused blank page rendering.
- **Layout Nesting**: Properly closed the fixed-sidebar flex container and main content regions.

### Changed
- **Synthesis Aesthetic**: Upgraded the loading overlay to a more professional "command-center" vibe, matching the user's provided reference.

## [v0.1.0] - 2026-04-29

### Fixed
- Resolved `gemini-1.5-pro` 404 errors by migrating to `gemini-1.5-flash-latest`.
- Fixed server-side `cookies()` access errors in Next.js 16.
- Stabilized `/auth/callback` route.
- Cleared corrupted Turbopack cache.

### Changed
- Migrated `middleware.ts` to `proxy.ts`.
- Updated `AuthContext` for faster dashboard rendering.
