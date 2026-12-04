# IPL-002: Create frontend application shell and design tokens

**Priority:** P0  
**Milestone:** Alpha 0.1  
**Area:** Frontend  
**Status:** Backlog

Create the responsive application shell and reusable visual foundations for the franchise-management experience.

### User story
As a player, I want a polished and readable management interface so that I can navigate franchise operations without feeling overwhelmed.

### Scope
- React + TypeScript + Vite application.
- Routing and application layout.
- Dark premium design tokens: surfaces, text, borders, spacing, typography and restrained gold accent.
- Franchise colour token support.
- Reusable buttons, cards, tabs, tables, badges, empty states and modal primitives.
- Responsive navigation for desktop and mobile.
- Accessibility baseline: keyboard focus, semantic structure and contrast checks.

### Non-goals
- 3D stadium.
- Animated player models.
- Full dashboard data integration.

### Acceptance criteria
- [ ] App starts locally using documented commands.
- [ ] Design tokens are centralised and documented.
- [ ] Shared components have basic usage examples.
- [ ] Navigation works at mobile and desktop widths.
- [ ] No critical accessibility or console errors in the shell.
- [ ] UI does not depend on live backend availability to render its shell.

### Dependencies
IPL-001.

### Test plan
Component tests for navigation and shared controls; responsive smoke test at mobile/tablet/desktop breakpoints.
