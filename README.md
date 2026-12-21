# Île de Nathan

Portfolio 3D interactif de **Nathan Bonelli**. Une île-village miniature inspirée d’*Animal Crossing: New Horizons* : on se promène, on parle aux villageois, chacun raconte un sujet public (Nathan, ses projets, les liens).

## Lancer

```bash
npm install
npm run dev
```

Puis ouvrir l’URL Vite (en général `http://localhost:5173`).

```bash
npm run typecheck
npm run build
npm run preview
```

## Contrôles

- **WASD** ou **flèches** : marcher
- **Clic / tap** sur le sol : aller vers le point
- **E**, **Espace**, ou clic sur un villageois proche : dialogue
- **Quick Portfolio** : version texte accessible
- **C** : courbure de l’horizon

## Agents

Lire `AGENTS.md`, `docs/PLAN.md` et `docs/BIBLE.md`. Le skill `do-the-git-thing` (`v0.3.0`) est vendored dans :

- `.cursor/skills/do-the-git-thing/`
- `.claude/skills/do-the-git-thing/`
- `.agents/skills/do-the-git-thing/`

Réinstall :

```bash
npx skills add nbonelli/do-the-git-thing@v0.3.0
```

## Roster public

Nathan (Theodo FinTech, CCAR-F), *Où va mon argent*, *do-the-git-thing*, *GeoPrice*, *VetoLib*, *Lichii*, Contact / Links.
