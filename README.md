# Walio Cloths

3D shop site: a spinning ring of shirts, a filterable shirt wall, a 3D preview for custom designs,
and ordering on WhatsApp or Instagram.

## Admin panel
Open `admin.html` on the live site. Manage products, offers and coupons, announcements, prices and shipping.
Saving needs a GitHub access key with write access to this repository.
Coupon codes are stored in `settings.json`, which is public: treat them as promotions, not secrets.
Orders and revenue are not tracked; orders arrive on WhatsApp.

## Run it
`python3 -m http.server` in this folder, then open http://localhost:8000

## Publish with GitHub Pages
Repository Settings → Pages → Deploy from a branch → `3d-website`, folder `/ (root)`.

`index.html.html` is the previous site, left unchanged.
