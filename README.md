# Walio Cloths

3D shop site: a spinning ring of shirts, a filterable shirt wall, a 3D preview for custom designs,
and ordering on WhatsApp or Instagram.

## Change shirts and prices
Edit `products.js`. Photos go in `assets/shirts/` (use original photos when you have them; the
current ones are cut from Instagram screenshots). `assets/cut/` holds the transparent cut-outs
used in the spinning ring.

Delivery terms, size chart and contact details are text in `index.html`.

## Run it
`python3 -m http.server` in this folder, then open http://localhost:8000

## Publish with GitHub Pages
Repository Settings → Pages → Deploy from a branch → `3d-website`, folder `/ (root)`.

`index.html.html` is the previous site, left unchanged.
