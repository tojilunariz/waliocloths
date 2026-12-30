# Walio Cloths

3D shop site: a spinning ring of shirts, a filterable shirt wall, a 3D preview for custom designs,
and ordering on WhatsApp or Instagram.

## Prices, shipping and UPI ID
Open `admin.html` on the live site (needs a GitHub access key with write access to this repository),
or edit `settings.json`.

## Shirts
Edit `products.js`. Photos go in `assets/shirts/`; `assets/cut/` holds the cut-outs for the spinning ring.
Size chart and contact details are text in `index.html`.

## Payments and pictures
Checkout is UPI only: Google Pay and PhonePe buttons (phones), QR code and UPI ID. App buttons can be
declined for a personal UPI ID; a business UPI ID is more reliable.
The site cannot verify payment: check your bank before shipping.
Customers' pictures are not uploaded anywhere; they attach them in WhatsApp.
The contact and WhatsApp number is in `products.js` and `index.html`.

`pins.json` comes from the India Post pincode directory (data.gov.in).

## Run it
`python3 -m http.server` in this folder, then open http://localhost:8000

## Publish with GitHub Pages
Repository Settings → Pages → Deploy from a branch → `3d-website`, folder `/ (root)`.

`index.html.html` is the previous site, left unchanged.
