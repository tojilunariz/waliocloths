# Walio Cloths

3D shop site. Customers turn the shirt, pick a colour and size, and send the order on WhatsApp.

## Add your real shirts
Edit `products.js`. Put design files (transparent PNG) in `assets/`, set `print` to the file path,
set the `price`, and set `sample: false`.

Delivery terms and contact details also appear as text in `index.html`; change both places.

## Run it
`python3 -m http.server` in this folder, then open http://localhost:8000
(opening `index.html` by double-click will not work).

## Publish with GitHub Pages
Repository Settings → Pages → Deploy from a branch → `3d-website`, folder `/ (root)`.

`index.html.html` is the previous site, left unchanged.
