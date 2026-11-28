# DealForge (Quote & Contract Forge)

High-converting multilingual workspace to generate commercial quotes, proposals, and service contracts in 7 languages with clean PDF export and native Arabic RTL support.

## Supported Languages (7 Locales)

- Portuguese (`pt`) - LTR
- English (`en`) - LTR
- French (`fr`) - LTR
- Cabo Verdean Creole (`kea`) - LTR
- Spanish (`es`) - LTR
- Arabic (`ar`) - RTL (`dir="rtl"`)
- Chinese (`zh`) - LTR

## Core Specifications (v1)

- **Currencies per document:** `EUR`, `USD`, `CVE`
- **Document types:** Quote / Commercial Proposal and Service Agreement
- **Pricing & Tax Engine:** Line items, optional discount (`percentage %` or `fixed amount`), and editable tax/VAT rate (`0%`, `15%`, `20%`, `23%`, or custom)
- **Editable Sections:** Provider details, client details, deliverables, payment schedule, clauses, and signature blocks
- **Architecture:** Lightweight Next.js + TypeScript frontend (Vercel-ready) with zero VPS overhead

## Project Structure

- `src/app/` - App Router pages and dynamic LTR/RTL layout
- `src/i18n/` - Locale metadata and 7-language dictionaries (`pt`, `en`, `fr`, `kea`, `es`, `ar`, `zh`)
- `src/domain/` - Strict types, currency formatters, and calculation engine
- `src/components/` - Document editor, live preview, and PDF export
- `src/tests/` - Automated unit tests for pricing, discounts, taxes, and currencies

## Roadmap

- [x] Phase 0: Repository setup & MIT license
- [x] Phase A: Folder architecture & v1 functional specification
- [ ] Phase B: Types, currency rules (`EUR`, `USD`, `CVE`) & calculation engine + tests
- [ ] Phase C: 7-language dictionary (`pt`, `en`, `fr`, `kea`, `es`, `ar`, `zh`) with RTL support
- [ ] Phase D: Interactive editor, live preview & PDF export
- [ ] Phase E: Production deployment on Vercel

## License

Released under the MIT License.
