# Swizzle

**Home bar, recipes and drink log for Home Assistant.**

> **Status: early.** The Bar works: one or more bars, what is in them, and what is running low. So do Drinks: 40 built-in recipes, your own next to them, and a Make screen to follow. Swizzle doesn't yet tell you what you can make from your bar, the other screens are empty, and there is no release. What it will do, and in which order, is in [SPEC.md](SPEC.md).

Swizzle will answer one question at a glance: what can I make right now, and what one purchase would open up the most? It puts three things together:

- **Recipe book**: drinks, each with one or more versions (the classic, your own, a friend's).
- **Bar**: what you have at home, from bottles and bitters to limes and eggs.
- **Log**: what you made, which version, and how it was.

It runs inside Home Assistant, with no extra server, no account, and no AI or cloud calls of its own. The panel is in English and Swedish.

Needs Home Assistant 2026.11 or later.

## What works today

- **Drinks**: search by name or ingredient. Each drink has one or more versions, with the glass drawn and the steps written out.
- **Your own version**: change anything in a recipe and save it as a version of your own. The original stays, and Swizzle shows what differs.
- **Make**: the recipe in large type for a phone or tablet at the bar, for one or several drinks, in ml, cl or oz.
- **Bar**: have, low or out for everything you keep at home, in one or more bars.

## Development

```bash
python3.14 -m venv .venv
.venv/bin/pip install -r requirements_test.txt
.venv/bin/pytest
```

The panel is TypeScript and Lit in `frontend/`, built into `custom_components/swizzle/frontend/`. The built files are committed, and CI checks that they match the source.

```bash
cd frontend
npm ci
npm run build
npm test
```

## Related

[Vitola](https://github.com/viktr68/ha-vitola), a cigar humidor and tasting journal for Home Assistant, is Swizzle's sibling. The two are separate integrations and share no code at run time.

## License

[MIT](LICENSE)
