# Architecture
- Store daily practice form payloads in date-scoped daily_practice_logs.notes, not profile configuration, so persisted schedules cannot leak yesterday's answers.
- Store gratitude items in gratitude_entries with an explicit period and local calendar date so morning and evening remain independent.
- Use a shared local-day subscription with visibility and minute checks; remount daily forms on date changes to reset timers and drafts.
- Keep password recovery at a public `/reset-password` route and send recovery links to the current site origin, so expired sessions can still recover access.
- The app talks only to the project's own Supabase (src/lib/externalSupabase.ts); Vite/Vitest alias `@/integrations/supabase/client` to it, because the Cloud-generated client is not ours to edit and Cloud is being retired.
- Edge functions in supabase/functions are deployed to the own Supabase with the Supabase CLI, not by Lovable Cloud.
- Generate weekly AI summaries only on user demand from aggregated practice counts, never diary or gratitude text; cache them per user and week with a source hash to avoid repeat billing.
