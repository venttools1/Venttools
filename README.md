# VentTools 2.0.12

The public calculators are the [ductwork offset calculator](https://venttools.com/ductwork-offset-calculator/) and the [ductulator](https://venttools.com/round-rectangular-duct-converter/). Both run in the browser. The Android project is separate.

## Branding

The homepage uses the full VentTools fan badge. The header, favicon and installed web app use the compact axial fan. The orange spiral illustration identifies the offset calculator.

## Ductulator

Use the drawing size and select a maximum duct height or width for a rectangular result. Allow for joints, insulation and clearances separately. The calculator rounds the maximum side down and the other side up in 25 mm increments. For a round result, the calculator selects the first listed diameter that preserves area. No result is suggested outside the supported range. The red warning above 4 to 1 is advisory.

| Mode | Drawing | Limit | Proposal |
| --- | --- | --- | --- |
| Round to rectangular | Ø355 mm | 200 mm high | 500 × 200 mm |
| Rectangular to round | 500 × 300 mm | — | Ø450 mm |
| Resize rectangular | 1200 × 330 mm | 650 mm wide | 650 × 625 mm |

These are area comparisons. Under **Show calculation**, friction-equivalent diameters use the Huebscher equation in [ASHRAE Fundamentals, Duct Design](https://handbook.ashrae.org/Handbooks/F25/SI/F25_Ch21/F25_Ch21_si.aspx). Obtain approval before changing the design.

Run `node tests/ductulator.test.js` from the project root to check the sizing examples, ranges and rounding.

## Offset calculator

The two bends must have the same angle and take-off. With a 300 mm rise, 250 mm sideways offset and 45° bends, the roll angle is 50.2° from horizontal.

| Duct and bend | Take-off per bend | Straight cut |
| --- | ---: | ---: |
| Ø200 pressed BU | 83 mm | 386.3 mm |
| Ø250 segmented BFU (new default) | 104 mm | 344.3 mm |
| Ø250 pressed BU | 103 mm | 346.3 mm |
| Ø315 segmented BFU | 130 mm | 292.3 mm |

The sketch has a blue centre piece, spiral seams and four joint collars. Smooth bends appear through Ø200. Larger sizes generally show segmented bends. A published pressed selection, including custom Ø224 at 45°, shows the matching smooth fitting. Choose the correct series at Ø250 × 45°. With a measured take-off, changing the illustration keeps the measured value. The segment count is schematic. Always confirm the fitting dimensions before cutting.

- [Lindab BU 45°](https://itsolution.lindab.com/LindabWebProductsDoc/html/ads/bu45.html)
- [Lindab BFU](https://itsolution.lindab.com/lindabwebproductsdoc/pdf/documentation/ads/lindab/technical/bfu.pdf)

## Temporarily paused pages

The damper calculator, its two guides, engineering references, Project Pack and site sheet show an unavailable notice for old bookmarks. This release leaves saved project data in the browser. Clearing site data may delete those records. Retain the earlier source to restore these features later.

## Production

The existing Cloudflare Worker `venttools1` serves static assets from the repository root. There is no build step. The default branch is connected to Cloudflare Workers Builds. Preview locally with `npx wrangler dev`. Keep the verification files, asset exclusions and worker settings in place.

After release, reopen the site online and verify the version in the footer. Check the two calculators, shortcuts, old damper bookmarks, cookie choices and offline mode. Existing home-screen copies may need a refresh. Avoid clearing browser storage to preserve project records. To roll back, revert the release commit and confirm the previous deployment is serving again.

The publisher tag and ads.txt are retained. Ad serving remains disabled.

## Duct fitter’s shop

The [tool guide](https://venttools.com/shop/) has 11 Tooled-Up listings and a link to the Klein UK crimper page. The product choices and drawings are illustrative. The site doesn't take orders, display a fixed price or collect payment. The bookmarks and clipboard work on the current page. The email link opens a draft addressed to info@venttools.com for supplier sponsorship enquiries. It doesn't send any mail automatically.

The initial release uses **ordinary supplier links**. There is no affiliate partner ID, tracking pixel or active commission. The outbound click and sponsorship link events use the existing optional analytics setting. These measure interest only. Use the network report for approved orders.

1. Apply as a publisher for [Tooled-Up on Awin](https://ui.awin.com/merchant-profile/496). Confirm merchant acceptance, permissions for product deep links, approved domains, disclosures, current terms and any restrictions before switching on links. There is no paid search campaign.
2. Update the privacy and cookie notices for the accepted partner and the consent choices. Set the public publisher number in the publisher constant in shop/shop.js. Keep credentials and private account data out of the repository. Bump the script query and service worker version together.
3. Test the Ad labels and the independent, initially unchecked Awin option. With that option off, visits still go to the supplier directly. With it on, the eleven eligible links use [Awin deep links](https://success.awin.com/articles/en_US/Knowledge/What-is-deep-linking-and-why-should-I-use-this) with the [consent signal](https://help.awin.com/developers/docs/consent-framework-for-partners). The Klein page is unaffected. Unchecking the option restores direct links.
4. Validate the encoded targets against Awin’s own link builder and test the destinations in preview before rolling out. Confirm the exact tool variant, NI delivery, kit contents and stock with the supplier when updating entries.

Run `node tests/shop.test.js` to check the catalogue, links, drawings and cached shop assets. On a phone, try each filter, save tools from two categories, copy the list, remove a tool, follow a copied link, and test with the connection switched off. The supplier links need an internet connection.
