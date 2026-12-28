# Re-download the World Bank indicators and compare them with the stored snapshot.
# Needs internet access and jsonlite. Run from the repository root.
# The World Bank revises series, so small differences are expected and are printed.
library(jsonlite); options(timeout = 120)
wb <- function(code, who, extra = "") {
  u <- paste0("https://api.worldbank.org/v2/country/", who, "/indicator/", code, "?format=json&per_page=400", extra)
  x <- fromJSON(u)[[2]]; stopifnot(is.data.frame(x))
  x <- x[!is.na(x$value), ]; data.frame(iso3 = x$countryiso3code, year = as.integer(x$date), value = as.numeric(x$value))
}
snap <- read.csv("data/wdi_india_series.csv")
for (code in unique(snap$indicator)) {
  z <- merge(snap[snap$indicator == code, c("year", "value")], wb(code, "IND")[c("year", "value")], by = "year", suffixes = c("_snapshot", "_live"))
  cat(code, ": ", nrow(z), " matched years, largest difference ", signif(max(abs(z$value_snapshot - z$value_live)), 3), "\n", sep = "")
}
cs <- read.csv("data/wdi_crosssection_2021.csv")
codes <- c(account_female_pct = "FX.OWN.TOTL.FE.ZS", account_male_pct = "FX.OWN.TOTL.MA.ZS", lfp_female_pct = "SL.TLF.CACT.FE.ZS", gdp_pc_ppp_2021usd = "NY.GDP.PCAP.PP.KD")
for (v in names(codes)) {
  z <- merge(cs[c("iso3", v)], wb(codes[[v]], "all", "&date=2021")[c("iso3", "value")], by = "iso3")
  cat(v, ": ", nrow(z), " matched countries, largest difference ", signif(max(abs(z[[v]] - z$value), na.rm = TRUE), 3), "\n", sep = "")
}
