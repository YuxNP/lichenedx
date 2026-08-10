# lichendex
Searchable database of lichen specialized metabolites
A searchable database of lichen specialized metabolites.

LichenDex consolidates the scattered century-long literature on lichen secondary chemistry into a single structured, machine-readable table. Each record links a named compound to a structure, an exact mass, a chemical classification, and a primary literature reference — the four things needed to go from an LC-HRMS feature to a named lichen substance.

The database is built for dereplication of untargeted LC-HRMS metabolomics data. Most existing lichen chemistry resources are TLC/HPTLC-oriented (retention behaviour, spot colour) or are prose compendia. LichenDex is designed to be joined against a feature table.

Current release: lichendex_08102026.csv — 1,336 records, 24 fields. Updated 10 August 2026.


2D structure depictions
------------------------
The public interface includes pre-rendered SVG structure depictions in `assets/structures/`. Images are generated from a valid `smiles` value when available, with the legacy `Structure` field used as a fallback when it contains a parseable structure string. The current release contains 1,172 renderable structures. Records without a valid structure string remain in the database and are displayed without a structure image.

The `InCHl key` field is an InChIKey identifier; an InChIKey alone cannot be converted back into a molecular structure.

Scope

In scope: specialized (secondary) metabolites reported from lichenized fungi and their symbionts — depsides, depsidones, dibenzofurans, xanthones, anthraquinones, usnic acids, pulvinic acids, terpenoids, aliphatic acids, chromones, and the chlorinated derivatives of the above.

Out of scope: primary metabolites, polysaccharides and other polymers, compounds reported only from cultured mycobionts without a whole-thallus report, and elemental/inorganic analytes.

The table is compound-centric, not occurrence-centric. One row is one molecular entity, not one species-compound observation. Producing-organism records are on the roadmap (see below), not in this release.
Cross-references point to:

LOTUS — https://lotus.naturalproducts.net
ChEMBL — https://www.ebi.ac.uk/chembl/
NPAtlas — https://www.npatlas.org
NPMRD — https://np-mrd.org

LichenDex does not redistribute data from these resources beyond identifiers and links; users should cite the underlying resources directly when relying on them.
