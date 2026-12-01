# Service Sections: WordPress ACF Free + Custom Builder Setup

Reusable section storage and visual editor for the `services` custom post type on **ACF Free 6.8.11** (no ACF Pro required).

## Architecture

```text
WordPress Services CPT (Service Sections Builder plugin)
  → saves JSON string to ACF Free textarea `service_sections_json`
  → WP REST API (`GET /wp-json/wp/v2/services/:id` → `acf.service_sections_json`)
  → Frontend `parseServiceSectionsJson()` in `lib/service-sections/adapters.ts`
  → `ServiceSections` renderer (Phase D)
```

| File | Purpose |
| --- | --- |
| `wordpress/acf-json/group_service_sections.json` | ACF Free field group **Service Sections** (`service_sections_json` textarea, `show_in_rest: 1`, `post_type == services`) |
| `wordpress/plugins/grehasoft-service-sections-builder/` | Standalone WordPress admin plugin providing the visual section builder for all 13 layouts |
| `wordpress/content/website-design-service-sections.json` | Validated 17-section Website Design pilot payload shaped as `{ "acf": { "service_sections_json": "..." } }` |

## Manual Deployment Steps (WordPress)

1. **Import ACF Field Group:**
   - In WordPress Admin (`https://cms.grehasoft.com/wp-admin`), go to **ACF → Tools → Import Field Groups** and import `wordpress/acf-json/group_service_sections.json`.
   - Verify the **Service Sections** group is active for Post Type `services` with **Show in REST API** enabled.
2. **Install & Activate the Builder Plugin:**
   - Zip `wordpress/plugins/grehasoft-service-sections-builder/` and upload via **Plugins → Add New → Upload Plugin** (or deploy to `wp-content/plugins/grehasoft-service-sections-builder/`).
   - Activate **Grehasoft Service Sections Builder**.
3. **Populate Pilot Post (ID `4737` – Website Design):**
   - Open **Services → Website Design (ID `4737`)** in WordPress Admin.
   - Leave `layout_type` as `technology` until Phase D cutover.
   - In the **Service Sections Builder** meta box, click **Advanced: Raw JSON**, paste the JSON array from `acf.service_sections_json` in `wordpress/content/website-design-service-sections.json`, click **Apply JSON to Visual Builder**, verify all 17 sections appear, and click **Update**.
4. **Verify REST API Output:**
   - Request `GET https://cms.grehasoft.com/wp-json/wp/v2/services/4737` and confirm `acf.service_sections_json` contains the 17-section JSON string while all 23 legacy `acf.*` keys remain unchanged.
