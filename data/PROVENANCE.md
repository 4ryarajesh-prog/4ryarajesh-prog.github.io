# Data provenance

Retrieved 28 December 2026 unless stated. Cite the original producers, not this repository.

## maddison_2020_ind_chn_gbr.csv
- **Producer:** Maddison Project Database, version 2020. Bolt, J. and van Zanden, J. L. (2020), "Maddison style estimates of the evolution of the world economy. A new 2020 update".
- **Licence:** CC BY 4.0
- **Obtained from:** `owid/owid-datasets` on GitHub, commit `6155d4ca1ea14ef30e753010a25521eeb416e8a2`, folder "Maddison Project Database 2020 (Bolt and van Zanden (2020))". That copy was retrieved from Groningen on 16 November 2020.
- **Transformations:** kept India, China and United Kingdom from year 1000; dropped the total GDP column and rows with neither income nor population; rounded population to whole persons. No interpolation.
- **Units:** GDP per capita in 2011 international dollars; population in persons.
- **Known breaks:** India 1946/47 (Partition), United Kingdom 1920/21 (Irish Free State), England only before 1700.
- **Superseded by:** the 2023 update, doi:10.1111/joes.12618. Not used here because the file could not be retrieved during the build.

## life_expectancy_ind_chn_gbr.csv
- **Producers:** Clio Infra (Zijdeman, R. and Ribeira da Silva, F. 2015, hdl:10622/LKYT53) before 1950; UN Population Division (2019) from 1950. Compiled by Our World in Data.
- **Obtained from:** same repository and commit, folder "Life expectancy - Riley (2005), Clio Infra (2015), and UN (2019)".
- **Transformations:** three countries kept. **Known break:** 1950, change of source.

## rbi_branches_population_group.csv
- **Producer:** Reserve Bank of India, Handbook of Statistics on Indian Economy.
- **1980 to 2021:** Table 57, 15 September 2021, https://rbi.org.in/scripts/PublicationsView.aspx?id=20462
- **1969 to 1979:** 3 March 2006 edition, https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=8227, compared with the Handbook PDF tables numbered 54, 55, 63 and 65.
- **Discrepancy:** Table 54 prints 7,148 semi-urban offices for 1977; the others print 7,248. The second value is the only one consistent with the printed total of 24,802.
- **Checks:** the four groups sum to the printed total in all 51 years.
- **Known breaks:** no data for 1970 and 1971. Up to 2005 the source is the Basic Statistical Returns; from 2006 it is the Central Information System for Banking Infrastructure. Census reclassifications also move centres between groups. Administrative offices are excluded.

## rbi_state_branches_1969_2001.csv
- **Producer:** Reserve Bank of India, Appendix Table II.13, 15 November 2001, https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=3344
- **Checks:** states sum to every printed regional total and to 8,262 (1969), 65,556 (2000) and 65,800 (2001).
- **Transformations:** figures printed as 0 for the population per branch of Jharkhand, Chhattisgarh and Uttaranchal are stored as missing. "-" is stored as missing. The columns on branches opened are omitted.
- **Notes:** Goa in 1969 includes Daman and Diu. National figures for 2000 and 2001 exclude non-scheduled banks.

## rbi_deposits_credit_population_group.csv
- **Producer:** Reserve Bank of India, Handbook of Statistics on Indian Economy, "Deposits and Credit of Scheduled Commercial Banks, According to Population Group".
- **1989 to 1996:** Table 52, 15 September 2018, https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=18517, converted from Rs billion to Rs crore (multiplied by 100).
- **1997 to 2026:** Table 47, 31 July 2026, https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=23872
- **Checks:** ten overlapping years compared across the two editions; all 80 values match.
- **Known breaks:** last Friday of June to 1989, 31 March from 1990. Credit is by place of utilisation. Nominal values.

## wdi_india_series.csv and wdi_crosssection_2021.csv
- **Producer:** World Bank, World Development Indicators and Global Findex. **Licence:** CC BY 4.0.
- **Indicators and API revision date:**
  - `FX.OWN.TOTL.FE.ZS`, account ownership, women 15+: India 2026-11-11, cross-section 2026-10-08
  - `FX.OWN.TOTL.MA.ZS`, account ownership, men 15+: India 2026-12-16, cross-section 2026-11-11
  - `SL.TLF.CACT.FE.ZS`, female labor force participation, modeled ILO estimate: India 2026-11-11, cross-section 2026-07-13
  - `NY.GDP.PCAP.PP.KD`, GDP per capita, PPP, constant 2021 international dollars: 2026-11-11
  - `FS.AST.PRVT.GD.ZS`, domestic credit to private sector, percent of GDP: 2026-12-16
- **Transformations:** in the cross-section, account shares are rounded to two decimals and income to the dollar. Coverage is the 120 economies with Findex data for 2021.
- **Missing:** Kosovo has no participation figure, Venezuela has no income figure.
- **Known break:** credit to GDP falls from 51.9 to 38.2 between 2015 and 2016.

## How the web tables were captured
The build environment could not download files directly from the RBI or World Bank servers. The tables were read from the public pages and the public API through an automated page reader, which can introduce transcription errors. The arithmetic checks above cover the RBI branch, state and credit files. The World Bank values have **not** been compared with a direct download. Run `scripts/00-refresh-worldbank.R` to do that.

## colonial_schema.csv
A proposed schema. It contains no observations.
