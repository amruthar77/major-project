# Crime Intelligence UI Redesign

This version keeps the existing frontend functionality while applying the new light government-portal visual system.

## Main changes
- Full-width Karnataka Police-style top header/navigation; sidebar removed.
- FAQ and Contact navigation removed.
- Added About Us page at `/about`.
- Added AI Models route at `/ai-models`.
- Added clickable four-part project wheel on the admin dashboard.
- Dashboard statistics are displayed around the project wheel instead of the old horizontal stats strip / pie and bar dashboard section.
- Dashboard keeps the AI hotspot map and supporting KDE/Hawkes analysis.
- Added non-sticky government-style footer as the final page section.
- Citizen pages now use the common header/footer layout.
- Light blue/white base with blue-purple navigation and red/orange/green/purple module colors.
- Added generated portal assets under `src/assets/portal` and `public/portal`.

## Existing functionality preserved
- AI predicted hotspots and police-station filtering
- Low / Medium / High risk filtering
- Citizen-report risk escalation
- Patrol optimization
- Citizen reporting and validation
- Authentication and role-based routes
- Smart-city and AI model components
