# Phase 9 — MADAR Midnight Navy

Dark mode uses a midnight-navy canvas, a darker navigation rail, and progressively lighter slate surfaces. The overview orbit sits on solid midnight blue instead of a gradient. The original sign-in artwork is unchanged. Light mode retains its palette, typography, and layout.

| Purpose | Dark tokens |
| --- | --- |
| Canvas / rail / top bar | `#101722` / `#0B121D` / `#151F2D` |
| Panels / secondary surfaces / elevation | `#1B2636` / `#222F40` / `#29384A` |
| Selection / field edge / focus | `#303850` / `#788BA3` / `#A8C9EF` |
| Primary / secondary text | `#EEF3FA` / `#B6C3D4` |
| Brand text / primary action | `#BAA8FB` / `#A78BFA` |
| Information / success / warning / error text | `#9BC3EA` / `#71D0C5` / `#E6B566` / `#F1A3A0` |
| Chart blue / teal / amber / lavender / red | `#6FA8DC` / `#55C2B8` / `#E6B566` / `#A78BFA` / `#E39995` |

The rail separates navigation groups without changing their order, uses a logical-edge active marker that follows RTL and LTR, and keeps the collapsed icon buttons labeled. Input focus, disabled controls, selected tabs, and open disclosure headings use shared dark-only states.

The shared stylesheet defines the palette and dark-only variants. The same selectors cover explicit Dark and System when the OS prefers dark. Lavender is used for primary actions, branding, and the active navigation marker, not for large surfaces. Statuses keep their labels, and charts use blue, teal, amber, lavender, and red where appropriate. The five institutional roles and separate platform operator share the shell. Institution marks remain recognizable; dark overview panels use a neutral frame. CMS Admin is not themed.

Preview keeps the selected appearance when changing sample institutions or roles; the keyed workflow still resets on those switches. Appearance remains in memory and does not persist to storage or transfer to the live app. Normal institutional settings and theme defaults are unchanged.

No API, schema, authentication, authorization, tenant logic, or workflow data changes are part of this phase.
