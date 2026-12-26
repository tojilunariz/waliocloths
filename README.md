# Walio Cloths

3D shop site: a spinning ring of shirts, a filterable shirt wall, a 3D preview for custom designs,
and ordering on WhatsApp or Instagram.

## Change shirts and prices
Edit `products.js`. Photos go in `assets/shirts/` (use original photos when you have them; the
current ones are cut from Instagram screenshots). `assets/cut/` holds the transparent cut-outs
used in the spinning ring.

## Turn on Google Pay / UPI
In `products.js` fill in `upi` and `price`. A QR code with the order total then appears on each shirt.
The site cannot tell whether money arrived: check your bank or GPay app before shipping.
If you change delivery charges, change the text in `index.html` too.

Delivery terms, size chart and contact details are text in `index.html`.

## Run it
`python3 -m http.server` in this folder, then open http://localhost:8000

## Publish with GitHub Pages
Repository Settings → Pages → Deploy from a branch → `3d-website`, folder `/ (root)`.

`index.html.html` is the previous site, left unchanged.
