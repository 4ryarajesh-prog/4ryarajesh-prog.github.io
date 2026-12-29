# Indian Banking Atlas: descriptive series from Reserve Bank of India tables
# Run from the repository root:  Rscript scripts/02-banking-atlas.R
# STATUS: descriptive. Breaks in definition are reported, not smoothed.
g <- c("rural", "semi_urban", "urban", "metropolitan")
b <- read.csv("data/rbi_branches_population_group.csv")
stopifnot(all(rowSums(b[g]) == b$total))
s <- read.csv("data/rbi_state_branches_1969_2001.csv")
stopifnot(sum(s$branches_1969, na.rm = TRUE) == 8262, sum(s$branches_2001) == 65800)
d <- read.csv("data/rbi_deposits_credit_population_group.csv")
b$rural_share_pct <- round(100 * b$rural / b$total, 1)
cr <- d[paste0("credit_", g)]; dp <- d[paste0("deposits_", g)]
out <- data.frame(year = d$year,
  rural_share_credit_pct   = round(100 * cr$credit_rural / rowSums(cr), 1),
  rural_share_deposits_pct = round(100 * dp$deposits_rural / rowSums(dp), 1),
  rural_credit_deposit_pct = round(100 * cr$credit_rural / dp$deposits_rural, 1),
  metro_credit_deposit_pct = round(100 * cr$credit_metropolitan / dp$deposits_metropolitan, 1))
a <- merge(b[c("year", "total", "rural", "rural_share_pct")], out, all = TRUE)
write.csv(a, "results/banking_shares.csv", row.names = FALSE, na = "")
print(a[a$year %in% c(1969, 1980, 1990, 2005, 2006, 2021, 2026), ], row.names = FALSE)

# State convergence in population per branch, states observed in both years.
# RBI rounds population per branch to the nearest thousand.
x <- s[!is.na(s$pop_per_branch_1969_thousand) & !is.na(s$pop_per_branch_2001_thousand), ]
sdlog <- function(v) sd(log(v))
conv <- data.frame(n_states = nrow(x),
  sd_log_1969 = round(sdlog(x$pop_per_branch_1969_thousand), 3),
  sd_log_2001 = round(sdlog(x$pop_per_branch_2001_thousand), 3),
  rank_correlation = round(cor(x$pop_per_branch_1969_thousand, x$pop_per_branch_2001_thousand, method = "spearman"), 3))
print(conv); write.csv(conv, "results/state_convergence.csv", row.names = FALSE)

w <- read.csv("data/wdi_india_series.csv"); k <- w[w$indicator == "FS.AST.PRVT.GD.ZS", ]
j <- which.max(abs(diff(k$value)))
cat("Largest one-year move in credit/GDP:", k$year[j], "->", k$year[j + 1], round(diff(k$value)[j], 1), "points (treat as a series break)\n")
