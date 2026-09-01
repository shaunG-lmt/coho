# Coho Mapper

A client-side React and Leaflet map that links Companies House registration numbers to UK local authority districts.

## Local development

```sh
npm install
cp .env.example .env
npm run dev
```

Local development defaults to mock mode, so the map can be iterated without API credentials or GitHub Pages deployments. Set `VITE_DATA_MODE=live` in `.env` to test the real Worker locally. The Companies House API key is never a frontend variable.

The original ONS boundary file is converted from British National Grid (`EPSG:27700`) to WGS84 before both `npm run dev` and `npm run build`. The browser loads the generated `public/boundary-wgs84.geojson` directly, so coordinate conversion does not happen at runtime.

Useful mock registration numbers:

- `DM000001` and `DM000002` highlight the same authority and test multiple companies per region.
- `DM000003` highlights a second authority.
- `DM999999` tests a missing registered-office postcode.
- `NF000001` tests a not-found response.
- `ER000001` tests a Companies House error.

## Companies House proxy

The Worker keeps the Companies House key server-side while the map remains hosted on GitHub Pages:

```sh
cd worker
npx wrangler login
npx wrangler secret put COMPANIES_HOUSE_API_KEY
npx wrangler deploy
```

The Worker has `ALLOWED_ORIGIN` set to `https://shaung-lmt.github.io`. If the Pages URL differs, update `worker/wrangler.toml` before deploying. Add the resulting Worker URL as the repository variable `VITE_COMPANIES_HOUSE_PROXY_URL` under **Settings > Secrets and variables > Actions > Variables**.

## GitHub Pages

Enable GitHub Actions as the Pages source under **Settings > Pages**. Pushes to `main` build and deploy the site using `.github/workflows/deploy-pages.yml`.

The boundary dataset is ONS/Ordnance Survey Local Authority Districts (May 2025) BUC. Its source coordinates are British National Grid (`EPSG:27700`); the generated public asset is WGS84.
