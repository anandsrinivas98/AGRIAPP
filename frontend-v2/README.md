# AgriSense Frontend V2 Design System

This directory houses the **V2 Frontend Architecture** for AgriSense, built using the principles of:
- **`design-taste-frontend`**: Anti-slop layout rules, curated palettes, and custom typography to eliminate the generic "AI-generated" look.
- **`frontend-design`**: Structural hierarchy, bento rhythm, and production craftsmanship.
- **`improve-animations`**: Emil Kowalski's physics-based spring motion and tactile interaction models.

---

## 1. Directory Structure

```
frontend-v2/
├── components/
│   ├── layout/
│   │   ├── NavbarV2.tsx          # 68px single-line organic navigation
│   │   └── FooterV2.tsx          # Clean, semantic footer
│   ├── landing/
│   │   ├── HeroV2.tsx            # Left editorial headline + interactive telemetry card
│   │   ├── BentoFeaturesV2.tsx   # Asymmetric 4-cell bento grid
│   │   ├── LiveMetricsV2.tsx     # Real-time agro-telemetry metrics strip
│   │   └── CTASectionV2.tsx      # High-contrast single-intent CTA
│   └── ui/
│       ├── ButtonV2.tsx          # Tactile spring physics button (scale 0.98 on click)
│       ├── BadgeV2.tsx           # Subtle status badge with custom variant styling
│       └── motion.ts             # Emil Kowalski spring easing configurations
└── styles/
    └── v2-tokens.css             # Organic-modern CSS variables (Forest, Stone, Amber)
```

---

## 2. Design Tokens

### Color Calibration
- **Canvas:** `#F8F7F4` (Warm organic stone; replaces sterile cold gray)
- **Card Surface:** `#FFFFFF` with `rgba(14, 42, 28, 0.08)` 1px tactile borders
- **Primary Brand:** `#0E2A1C` (Deep botanical forest; WCAG AAA compliant)
- **Accent:** `#D97706` (Harvest amber for yields, alerts, and market signals)
- **Text Primary:** `#121814` (Deep charcoal, zero pure-black fatigue)

### Motion Directives (Emil Kowalski Philosophy)
- Spring Physics: `{ type: "spring", stiffness: 380, damping: 28 }`
- No infinite-loop floating emojis or decorative blur blobs.
- Hardware-accelerated `transform` and `opacity` exclusively.

---

## 3. Live Preview Route

The V2 components are mounted in the active Next.js development server at:
**[http://localhost:3000/v2](http://localhost:3000/v2)**
