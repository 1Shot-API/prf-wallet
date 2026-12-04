---
"@1shotapi/ows-provider": minor
---

Flyout position can now be changed from host CSS. The flyout reads `--ows-flyout-top`, `--ows-flyout-right`, `--ows-flyout-bottom`, `--ows-flyout-left` and `--ows-flyout-transform` from the `create()` container (or any ancestor), and falls back to the lower-right corner (16px margins) when they are unset. Set them to center the wallet or move it to another corner. Previously the position was fixed inline with `!important`, so host stylesheets could not move it. The narrow-viewport drawer ignores these properties.
