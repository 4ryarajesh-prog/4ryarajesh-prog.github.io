# 4ryarajesh-prog.github.io
Personal website, economic research and selected projects.

## The Economics of Belonging: research portfolio
| Page | Content | Status |
|---|---|---|
| `research.html` | All projects, filterable | Index |
| `great-divergence.html` | Great Divergence Observatory | Descriptive analysis |
| `atlas.html` | Indian Banking Atlas | Descriptive analysis |
| `women.html` | Women and Economic Agency | Descriptive analysis |
| `colonial.html` | Colonial Institutions Project | Proposal, plus a simulation |
| `econometrics.html` | Econometrics Laboratory | Simulation |
| `library.html` | Bibliography, notebook, templates, scripts | Resource |
| `data.html` | Dataset catalogue | Resource |

Earlier pages: `lab.html`, `india.html`, `findex.html`, `replication.html`, `agenda.html`, `divergence.html` (modern World Bank series), `agency.html`, `banking.html`, `identification.html`, `papers.html`.

## Reproduce
From the repository root, with R 4 or later (base R only):

    for f in scripts/0[1-5]-*.R; do Rscript "$f"; done

Outputs go to `results/`. `scripts/00-refresh-worldbank.R` needs internet access and `jsonlite`. Sources and checks are in `data/PROVENANCE.md`.

## Test
    pip install playwright && playwright install chromium
    python3 tests/run_tests.py

The site is static HTML with no build step. Serve it locally with `python3 -m http.server`, since the charts load CSV files.
