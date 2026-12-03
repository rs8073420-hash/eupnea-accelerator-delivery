# Eupnea Accelerator Delivery Platform

Founder Delivery Platform and Program Operations Console for the 8-Week Eupnea Accelerator.

## Core Capabilities
- **Founder & Team Authentication**: Personalized login with HMAC-SHA256 HttpOnly cookie sessions (`founder` and `admin` roles).
- **Onboarding & Program Orientation**: Downloadable PDF Terms & Conditions, digital acceptance tracking, and Orientation pack + live PDF generation.
- **8-Week Core Progress Bar (13 Tiles)**: `D` (day-ended auto completion), `DD` (Downloads), opt-in `BM*` & `M*` (excluded from `%`), `SA` (Assignment Submission), `BW` (Workshop Booking), `W` (Workshop Attendance), `R` (Tuesday Consulting Recommendations) — reaching **100%** strictly on core activities (`DD`, `SA`, `BW`, `W`, `R`).
- **Per-Week Modules**: Familiarity & Reflection Questionnaire, Weekly Assignment upload + deck link, Downloads, and Weekly Feedback.
- **Multi-Facet Filter Engines**: 3-Group filter bars, live-count queue tabs, minimum completion sliders, removable active chips, and quick reset across Overview Weeks (`/weeks`), Calendar (`/calendar`), Community (`/community`), and Admin (`/admin`).
- **Gemini AI Copilot (`gemini-4-hydrogen`)**: Weekly Startup Preparation Brief (`/weeks/[n]`) and 1-click Consulting Recommendation drafting (`/admin`), backed by Google Interactions API (`GEMINI_API_KEY`) with deterministic structured fallback.
- **Operations Desk (`/admin`)**: Founder onboarding, 6-state Review Queue, date simulation for `D` tile testing, curriculum/event publishing, direct messages, and filtered CSV export.

## Local Development & Production
```bash
npm install
npm run dev   # http://localhost:3010
```

Configure `.env.local` using `.env.example`:
- `GEMINI_API_KEY`
- `EUPNEA_SESSION_SECRET`
