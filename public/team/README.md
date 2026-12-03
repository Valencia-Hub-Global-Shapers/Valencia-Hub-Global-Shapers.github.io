Drop real team photos here, named to match the `photo` path in `data/team.json`
(e.g. `laura-ferrer.jpg`). Until a photo exists at that path, the site shows
an automatic initials avatar instead, so nothing breaks if this folder stays
empty during development.

Recommended: square or 4:3 photos, at least 600px wide, under ~300KB each.

## Site photos (not here, in `assets/img/`)

- `hub-hero.jpg`: homepage hero band. A wide landscape / aerial group
  shot works best; shown up to 520px tall, cropped `center 42%`.
  If the file is missing the band is simply hidden, so nothing breaks.

## Team page mosaic

The band under the Team page header is no longer a fixed group photo. It is
built automatically from every `photo` in `data/team.json`, reshuffled on
each visit, so adding or removing a member updates it with no extra work.
`photoPosition` is reused there to keep faces centred in each tile.
