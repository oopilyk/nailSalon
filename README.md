# Bollinger Nail Salon website

A one-page static site: plain HTML, CSS and a small script. There is no build step.

## Preview

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## How booking works

Booking is by phone. The first screen lists the four salons, each with a button that dials that salon. Every "Book now" button opens the same list in a dialog.

## Editing

| To change | Edit |
| --- | --- |
| A phone number | `index.html`: the hero panel, the Locations section, the footer, and the JSON-LD block in `<head>` |
| Opening hours | `index.html`: the hours shown in the Locations section, the `data-hours` attribute on the same card (Sunday first, 24-hour time), and the JSON-LD block |
| Holiday closures | `script.js`: yearly holidays are in `isHoliday()`, one-off dates go in `CLOSED_DATES`. Also update the sentence in the Locations section |
| Services and prices | `index.html`: the Services section |
| Colors and fonts | `styles.css`: the `:root` block at the top |

## Publishing

The live site is on Bluehost, next to the old WordPress install that still runs gift cards.

- Upload `index.html` to `public_html` **renamed to `new-home.html`**. Never upload it as `index.html`: that breaks WordPress checkout and PayPal, which use the home address.
- `styles.css`, `script.js` and `assets/` keep their names.
- A rule at the top of `public_html/.htaccess` ("BEGIN new homepage") shows `new-home.html` to ordinary visitors. Remove that block to bring back the old homepage.
- `wordpress/gift-card-pages.css` is a copy of the styling saved in WordPress under Appearance > Customize > Additional CSS.

GitHub Pages (`main`, root folder) is only a preview. Pushing does not update the live site.
