1. Overview
A mobile-first, fully client-side web application. The user enters a UK Companies House Company Registration Number (CRN). The application retrieves the company’s registered office postcode from the Companies House Public Data API, resolves that postcode to its Local Authority District via postcodes.io, and highlights the matching region on an interactive map of the United Kingdom.
Regions begin in a muted gray state. Successful lookups turn the corresponding Local Authority neon green (cyber style). Previously highlighted regions remain green. Hovering a green region shows a list of the CRNs (and company names) that discovered it. A Reset control returns the map camera to the full UK view without clearing any highlights.
No backend, no user accounts, no analytics.
2. Core User Flow

Application loads → interactive map centred on the United Kingdom with all Local Authority Districts rendered in muted gray. Region names are shown where practical.
User enters a Companies House CRN in the single input field at the top of the screen and submits.
Application calls the Companies House Public Data API.
Registered office postcode (postal_code) is extracted.
Postcode is sent to postcodes.io.
Local Authority GSS code (codes.admin_district) is extracted.
Matching polygon is found in the local GeoJSON via the LAD25CD property.
Region is restyled to cyber neon green (higher fill opacity + stronger border). Map smoothly fits bounds to the region.
Company name and CRN are associated with that region. Hovering the region displays the list of all CRNs and company names that have highlighted it.
User may enter further CRNs. Existing green highlights remain. New matches are added.
“Reset to UK view” control (spaced away from the input) returns the camera to the national view. Highlights stay green.

3. Data Sources & Exact Field Mapping
Boundary geometry

Source: Office for National Statistics (ONS) Open Geography Portal / data.gov.uk.
Dataset: Local Authority Districts (May 2025) Boundaries UK BUC (Ultra-generalised, 500 m, clipped to coastline).
Format: GeoJSON (loaded once on start, held in memory).
Required properties:
LAD25CD — official 9-character GSS code (primary matching key).
LAD25NM — official Local Authority name (for labels and tooltips).


Company data

Source: Companies House Public Data API (https://api.company-information.service.gov.uk).
Authentication: Free API key (HTTP Basic Auth — key as username, empty password). Key is embedded client-side.
Endpoint: Company profile (/company/{companyNumber}) or registered-office-address endpoint.
Critical fields:
registered_office_address.postal_code — full UK postcode.
Company name (for display alongside CRN).


Postcode → Local Authority

Source: postcodes.io (free, no key).
Critical fields:
codes.admin_district — GSS code matched exactly to LAD25CD.
admin_district — human-readable name (secondary confirmation).


Matching rule: Always match on GSS code (codes.admin_district ↔ LAD25CD).
4. Visual Design & Interaction

Basemap: Clean tile layer suitable for dark region styling. No style switching.
Default region style: Muted gray fill and borders. Names shown where practical.
Highlight style: Cyber neon green with noticeably higher fill opacity and a stronger border.
Map behaviour: Fully pan-able and zoomable at all times (mouse, touch, buttons). Mobile-first.
Camera: On successful highlight, smooth fit-bounds with padding so the whole region is visible.
Hover: On a green region, display a list of all CRNs and corresponding company names that have highlighted it. On gray regions, show the Local Authority name.
UI layout: CRN input at the top. Reset to UK view control clearly spaced away from the input to prevent accidental activation.

5. Functional Requirements & Acceptance Criteria
FR1 – Initial Load

Full set of UK Local Authority Districts from the May 2025 BUC GeoJSON rendered in muted gray.
Map interactive (pan/zoom) immediately.
Acceptance: All regions present, names visible where feasible, smooth performance on mobile and desktop, correct data attribution shown.

FR2 – CRN Lookup

Single input accepts standard Companies House CRN (including SC/NI prefixes).
Calls Companies House API and extracts registered_office_address.postal_code plus company name.
Acceptance: Valid companies with a postcode succeed; clear messaging for invalid CRN, not found, missing postcode, or API/network errors.

FR3 – Postcode Resolution & Matching

Postcode passed to postcodes.io; codes.admin_district matched exactly to LAD25CD.
Acceptance: Correct Local Authority identified and highlighted.

FR4 – Highlighting

Matching region changes to cyber neon green (higher opacity fill + stronger border).
Existing green regions remain green when new CRNs are processed.
Map camera smoothly fits the newly highlighted region.
Acceptance: Highlight is visually distinct; multiple regions can be green simultaneously; animation is smooth.

FR5 – Hover Information

Hovering a green region shows the list of CRNs and company names that discovered it.
Acceptance: Complete and accurate list appears; readable on mobile.

FR6 – Reset to UK View

Control returns the map camera to the national UK view and centre.
Existing green highlights are preserved.
Acceptance: Reliable one-action return to full UK view on mobile and desktop; highlights unchanged.

FR7 – Error Handling

Invalid CRN, missing postcode, API failures, or network issues produce clear user-facing messages.
Acceptance: Application remains stable; user can immediately retry.

FR8 – Mobile-First

Layout, input, controls, and touch interactions optimised for mobile.
Acceptance: Fully usable on modern smartphones; excellent desktop experience retained.

FR9 – Performance

GeoJSON loaded once; lookups feel responsive after API responses.
Acceptance: Initial map interactive quickly on typical mobile connections; highlights appear promptly.

6. Non-Functional Requirements

Pure client-side application.
Companies House API key embedded client-side (standard for this public API; document the implication).
Latest two major versions of major mobile and desktop browsers.
Correct attribution for ONS/Ordnance Survey boundaries, Companies House, postcodes.io, and basemap tiles.
Reasonable accessibility (contrast, clear messaging, usable controls).

7. Explicit Decisions Locked In

Reset preserves all green highlights.
Multiple CRNs for the same region → show full list on hover.
Display both company name and CRN.
CRN input at top; Reset control spaced away.
No limit on the number of simultaneously highlighted regions.
Full postcodes only (as supplied by Companies House).
No basemap switching, no analytics, no backend, no edge-case special handling beyond basic error messages.
