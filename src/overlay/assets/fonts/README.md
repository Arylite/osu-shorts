# Bundled fonts

`load-theme.ts` whitelists `theme.fonts.family` against the `.ttf`
file names in this directory (extension stripped = family name).
Themes requesting a family not listed here fall back to the default
bundled font with a logged warning - never a failed render.

`Outfit.ttf` and `RobotoMono.ttf` here are placeholders (not valid
font binaries) so the whitelist has real files to enumerate. Replace
them with real font files of the same name to ship actual
typography; no code changes required.
