# Tokens CSS — catalogue

<!-- FICHIER GÉNÉRÉ — NE PAS ÉDITER. Sources : bootstrap/02-design/tokens.css, bootstrap/02-design/tokens-canevas.css. Régénérer : npm run gen -->

79 variables extraites de la cible de parité V1 (ADR 0004), 26 relevées sur les planches (ADR 0023).
S'y ajoutent 9 variables posées par JS à l'exécution, déclarées avec une valeur par défaut dans `src/styles/tokens.css`.

| Variable | Valeur |
|---|---|
| `--color-bg` | `#0a0a0a` |
| `--color-bg-light` | `#111` |
| `--color-bg-lighter` | `#151515` |
| `--color-bg-surface` | `#1a1a1a` |
| `--color-bg-hover` | `#222` |
| `--color-bg-active` | `#2a2a2a` |
| `--color-bg-elevated` | `#333` |
| `--color-bg-muted` | `#444` |
| `--color-text` | `#fff` |
| `--color-text-muted` | `#888` |
| `--color-text-dimmed` | `#666` |
| `--color-text-faint` | `#555` |
| `--color-accent` | `#fff` |
| `--color-accent-hover` | `#ccc` |
| `--color-accent-muted` | `#888` |
| `--color-border` | `#222` |
| `--color-border-light` | `#333` |
| `--color-border-muted` | `#444` |
| `--color-error` | `#ff4444` |
| `--color-error-muted` | `#ff6b6b` |
| `--color-success` | `#fff` |
| `--transition-fast` | `0.15s ease` |
| `--transition-normal` | `0.2s ease` |
| `--transition-slow` | `0.3s ease` |
| `--radius-sm` | `4px` |
| `--radius-md` | `8px` |
| `--radius-lg` | `12px` |
| `--font-body` | `'Geist Mono', 'SF Mono', 'Monaco', 'Menlo', monospace` |
| `--font-sans` | `'DM Sans', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif` |
| `--sp-xs` | `4px` |
| `--sp-sm` | `8px` |
| `--sp-md` | `12px` |
| `--sp-base` | `16px` |
| `--sp-lg` | `20px` |
| `--sp-xl` | `24px` |
| `--sp-2xl` | `32px` |
| `--sp-3xl` | `40px` |
| `--fs-caption` | `10px` |
| `--fs-small` | `11px` |
| `--fs-body` | `12px` |
| `--fs-label` | `13px` |
| `--fs-subheading` | `14px` |
| `--fs-title` | `15px` |
| `--fs-heading` | `18px` |
| `--fs-section-title` | `22px` |
| `--fs-page-title` | `28px` |
| `--fs-hero` | `48px` |
| `--shadow-sm` | `0 1px 2px rgba(0, 0, 0, 0.3)` |
| `--shadow-md` | `0 4px 12px rgba(0, 0, 0, 0.4)` |
| `--shadow-lg` | `0 12px 32px rgba(0, 0, 0, 0.5)` |
| `--shadow-glow` | `0 0 40px rgba(255, 255, 255, 0.03)` |
| `--shadow-inset` | `inset 0 1px 0 rgba(255, 255, 255, 0.05)` |
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| `--ease-smooth` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| `--glass-bg` | `rgba(17, 17, 17, 0.78)` |
| `--glass-blur` | `blur(20px) saturate(150%)` |
| `--glass-border` | `rgba(255, 255, 255, 0.06)` |
| `--color-green` | `#4ade80` |
| `--ambient-intensity` | `0.03` |
| `--glass-hi` | `rgba(255, 255, 255, 0.10)` |
| `--glass-md` | `rgba(255, 255, 255, 0.06)` |
| `--glass-lo` | `rgba(255, 255, 255, 0.04)` |
| `--glass-xs` | `rgba(255, 255, 255, 0.025)` |
| `--font-mono` | `'Geist Mono', 'SF Mono', 'Monaco', 'Menlo', monospace` |
| `--surface-sidebar` | `rgba(17, 17, 17, 0.75)` |
| `--surface-player` | `rgba(17, 17, 17, 0.82)` |
| `--surface-flottante` | `rgba(25, 25, 25, 0.92)` |
| `--surface-modale` | `rgba(20, 20, 20, 0.95)` |
| `--voile-modale` | `rgba(0, 0, 0, 0.7)` |
| `--fond-plaque` | `rgba(0, 0, 0, 0.3)` |
| `--relief-audio` | `inset 0 1px 2px rgba(0, 0, 0, 0.4), 0 0.5px 0 rgba(255, 255, 255, 0.04)` |
| `--shadow-panel` | `-8px 0 40px rgba(0, 0, 0, 0.5)` |
| `--shadow-menu` | `0 8px 40px rgba(0, 0, 0, 0.55)` |
| `--shadow-modale` | `0 16px 64px rgba(0, 0, 0, 0.6)` |
| `--metal-argent` | `#9aa0a6` |
| `--metal-bronze` | `#cd7f32` |
| `--metal-platine` | `#c0c5ce` |
| `--metal-or` | `#ffd700` |
| `--plaque-metal` | `linear-gradient(135deg, #5c6168 0%, #9ba1a9 28%, #c0c5ce 50%, #9ba1a9 72%, #5c6168 100%)` |
| `--plaque-lustre` | `linear-gradient(105deg, transparent 0%, rgba(255, 255, 255, 0.05) 24%, rgba(255, 255, 255, 0.55) 44%, rgba(255, 255, 255, 0.85) 50%, rgba(255, 255, 255, 0.55) 56%, rgba(255, 255, 255, 0.05) 76%, transparent 100%)` |
| `--plaque-reflet` | `linear-gradient(105deg, transparent 38%, rgba(255, 255, 255, 0.55) 50%, transparent 62%)` |
| `--plaque-balai` | `linear-gradient(100deg, transparent 40%, rgba(255, 255, 255, 0.85) 50%, transparent 60%)` |
| `--plaque-relief` | `inset 0 1px 0 rgba(255, 255, 255, 0.45), inset 0 -1px 0 rgba(0, 0, 0, 0.35), 0 1px 2px rgba(0, 0, 0, 0.3)` |
| `--plaque-relief-barre` | `inset 0 1px 0 rgba(255, 255, 255, 0.5), inset 0 -1px 0 rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.35)` |
| `--plaque-bord` | `#8f949b` |
| `--plaque-encre` | `#14171a` |
| `--plaque-encre-lumiere` | `0 1px 0 rgba(255, 255, 255, 0.4)` |
| `--plaque-vis-lumiere` | `inset 0 1px 1px rgba(255, 255, 255, 0.35)` |
| `--color-text-secondary` | `#ccc` |
| `--pochette-relief` | `inset 0 1px 0 rgba(255, 255, 255, 0.12), inset 0 0 30px rgba(0, 0, 0, 0.4)` |
| `--ombre-bouton-rond` | `0 2px 12px rgba(0, 0, 0, 0.4)` |
| `--voile-carte` | `linear-gradient(90deg, rgba(10, 10, 10, 0.88) 0%, rgba(10, 10, 10, 0.35) 55%, transparent 100%)` |
| `--surface-panneau` | `rgba(10, 10, 10, 0.92)` |
| `--ombre-panneau` | `-8px 0 40px rgba(0, 0, 0, 0.45)` |
| `--ruban-carrousel` | `rgba(255, 255, 255, 0.28)` |
| `--particule-blanc` | `rgba(255, 255, 255, 0.9)` |
| `--particule-clair` | `rgba(198, 219, 235, 0.9)` |
| `--particule-moyen` | `rgba(120, 170, 210, 0.9)` |
| `--particule-sombre` | `rgba(86, 134, 176, 0.9)` |
| `--trait-convergence` | `rgba(198, 219, 235, 0.05)` |
| `--trait-courant` | `rgba(120, 170, 210, 0.1)` |
| `--lueur-convergence` | `radial-gradient(circle, rgba(198, 219, 235, 0.07) 0%, rgba(198, 219, 235, 0) 70%)` |
| `--arete-boite` | `rgba(255, 255, 255, 0.14)` |
| `--voile-bienvenue` | `rgba(0, 0, 0, 0.8)` |
