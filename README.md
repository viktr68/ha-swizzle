# Swizzle

**Home bar, recipes and drink log for Home Assistant.**

> **Status: early.** The Bar, the Drinks, Tonight, Shopping and the Log work: Swizzle knows what you have, 150 drinks and your own, what you can make now, what to buy next, and what you have made. The Menus screen is empty, and there is no release. What it will do, and in which order, is in [SPEC.md](SPEC.md).

Swizzle answers one question at a glance: what can I make right now, and what one purchase would open up the most? It puts three things together:

- **Recipe book**: drinks, each with one or more versions (the classic, your own, a friend's).
- **Bar**: what you have at home, from bottles and bitters to limes and eggs.
- **Log**: what you made, which version, and how it was.

It runs inside Home Assistant, with no extra server, no account, and no AI or cloud calls of its own. The panel is in English and Swedish.

Needs Home Assistant 2026.11 or later.

## What works today

- **Tonight**: what you can make at the bar you stand at, what needs a bottle from another bar, and what is one purchase away. Beer, wine and soft drinks too.
- **Shopping**: what has run out, and which purchase would open up the most drinks.
- **Want to make**: drinks to try. Swizzle tells you when you can make one.
- **Drinks**: search by name or ingredient. Each drink has one or more versions, with the glass drawn and the steps written out.
- **Your own version**: change anything in a recipe and save it as a version of your own. The original stays, and Swizzle shows what differs.
- **Make**: the recipe in large type for a phone or tablet at the bar, for one or several drinks, in ml, cl or oz.
- **Bar**: have, low or out for everything you keep at home, in one or more bars.
- **Log**: tap Made it, and give the drink stars, a note and photos. Log a beer or a glass of wine too. Made it differently? Save it as a version.
- **How much is left**, if you want to know: type it, set it by eye, or weigh the bottle, also with a scale in Home Assistant. Drinks you log lower it.

### For automations

| | |
|---|---|
| `sensor.swizzle_ready` | Drinks you can make now; their names, by bar, in the attribute `bars` |
| `sensor.swizzle_one_short` | Drinks one purchase away; the best purchases in `buy_next` |
| `sensor.swizzle_low`, `sensor.swizzle_out` | How many things are running low or out; their names in `items` |
| Event `swizzle_pour_logged` | Something was logged: `drink` and `version`, or `item`; `servings`, `bar`, `who` |
| Event `swizzle_want_ready` | A drink on the Want to make list can now be made: `drink`, `drink_id`, `bars` |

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
