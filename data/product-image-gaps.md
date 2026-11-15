# Product image coverage

The current workbook contains 212 products across seven departments. Every product has a local, SKU-specific SVG image so the storefront does not leave catalog cards blank.

| Image status | Products | Meaning |
| --- | ---: | --- |
| Exact image-map match | 57 | The existing image map identifies an exact product match. These image URLs are external and should be checked for availability and usage rights before relying on them commercially. |
| Local illustration | 155 | Original locally generated product-identification artwork, labeled as an illustration. It is not a photograph of the actual package. |

All 212 generated illustrations are stored under `public/product-images/` and are regenerated from the workbook during the build. Broken external image-map URLs fall back to the corresponding local illustration.

## Replacing an illustration with a package photo

Use a supplier-provided or otherwise authorized photograph of the exact product and variant. Add it to `data/productImageMap.json` under the normalized product name (lowercase words with punctuation removed), with `imageUrl`, `alt`, `match: "matched"`, and a `source` describing the authorized source. Do not mark a similar brand, flavor, or package size as an exact match.
