# Option thumbnails

One `.webp` per option, named after the option id, in the folder named after the
step — for example `shape/round.webp`, `setting/prong_4.webp`.

Generate the prompts with:

```bash
npm run ringbuilder:thumbnail-prompts
```

`scripts/thumbnail-prompts.json` then lists every file that belongs here along
with the exact prompt to generate it. Missing files fall back to line art or a
typeset tile, so the wizard works with none of these present.

The `shape/`, `setting/` and `shank/` images are also sent to the image model as
geometry references when a ring is rendered, so those three folders matter most.
