# Great Divergence Observatory: descriptive comparison of India, China and Britain
# Run from the repository root:  Rscript scripts/01-great-divergence.R
# Input : data/maddison_2020_ind_chn_gbr.csv (Maddison Project Database 2020)
# Output: results/divergence_benchmarks.csv, results/divergence_growth.csv
# STATUS: descriptive. No causal claim is made. No interpolation is performed.
m <- read.csv("data/maddison_2020_ind_chn_gbr.csv")
names(m) <- c("country", "year", "gdp", "pop")
get <- function(cn, yr, col) { v <- m[m$country == cn & m$year == yr, col]; if (length(v)) v else NA }
years <- c(1600, 1700, 1750, 1801, 1850, 1870, 1900, 1913, 1950, 1980, 2000, 2018)
# China has no 1801 estimate; 1800 is used for China and flagged in the output.
b <- do.call(rbind, lapply(years, function(y) {
  cy <- if (y == 1801) 1800 else y
  g <- get("India", y, "gdp"); c <- get("China", cy, "gdp"); u <- get("United Kingdom", y, "gdp")
  data.frame(year = y, china_year = cy, india = g, china = round(c), uk = u,
             india_uk_pct = round(100 * g / u, 1), china_uk_pct = round(100 * c / u, 1))
}))
b$india <- round(b$india); b$uk <- round(b$uk)
stopifnot(!anyNA(b))
print(b, row.names = FALSE)
write.csv(b, "results/divergence_benchmarks.csv", row.names = FALSE)

# Compound annual growth between benchmark years (percent a year)
per <- list(c(1600, 1700), c(1700, 1801), c(1801, 1870), c(1870, 1913), c(1913, 1950), c(1950, 1980), c(1980, 2018))
gr <- do.call(rbind, lapply(per, function(p) {
  f <- function(cn) { a <- p[1]; z <- p[2]
    if (cn == "China") { a <- ifelse(a == 1801, 1800, a); z <- ifelse(z == 1801, 1800, z) }
    round(100 * ((get(cn, z, "gdp") / get(cn, a, "gdp"))^(1 / (z - a)) - 1), 2) }
  data.frame(from = p[1], to = p[2], india = f("India"), china = f("China"), uk = f("United Kingdom"))
}))
print(gr, row.names = FALSE)
write.csv(gr, "results/divergence_growth.csv", row.names = FALSE)

# Territorial break check: population should not jump >5% in one year without a border change
for (cn in unique(m$country)) {
  p <- m[m$country == cn & !is.na(m$pop) & m$year >= 1820, ]; p <- p[order(p$year), ]
  i <- which(diff(p$year) == 1 & abs(diff(log(p$pop))) > .05)
  if (length(i)) cat("Possible territorial break:", cn, p$year[i], "->", p$year[i + 1], round(100 * (p$pop[i + 1] / p$pop[i] - 1), 1), "%\n")
}
