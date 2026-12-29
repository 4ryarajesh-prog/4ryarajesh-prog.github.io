# Women and Economic Agency: cross-country associations, 2021
# Run from the repository root:  Rscript scripts/03-women-agency.R
# STATUS: descriptive cross-section. Coefficients are associations, not effects.
# Standard errors are heteroskedasticity robust (HC1), computed in base R.
d <- read.csv("data/wdi_crosssection_2021.csv")
d$gap <- d$account_male_pct - d$account_female_pct
d$lg <- log(d$gdp_pc_ppp_2021usd)
d <- d[complete.cases(d[c("lfp_female_pct", "lg", "account_female_pct", "gap")]), ]
d$lgc <- d$lg - mean(d$lg)
hc1 <- function(m) { X <- model.matrix(m); e <- resid(m); n <- nrow(X); k <- ncol(X)
  B <- solve(crossprod(X)); sqrt(diag(n / (n - k) * B %*% crossprod(X * e) %*% B)) }
spec <- list(
  "(1) Accounts only"        = lfp_female_pct ~ account_female_pct,
  "(2) Income, quadratic"    = lfp_female_pct ~ lgc + I(lgc^2),
  "(3) Accounts and income"  = lfp_female_pct ~ account_female_pct + lgc + I(lgc^2),
  "(4) Gender gap in accounts" = lfp_female_pct ~ gap + lgc + I(lgc^2),
  "(5) Gap on income"        = gap ~ lgc)
res <- do.call(rbind, lapply(names(spec), function(nm) {
  m <- lm(spec[[nm]], data = d); se <- hc1(m); b <- coef(m)
  tcrit <- qt(.975, df.residual(m))
  data.frame(model = nm, outcome = all.vars(spec[[nm]])[1], term = names(b), estimate = round(b, 3), se_hc1 = round(se, 3),
             ci_low = round(b - tcrit * se, 3), ci_high = round(b + tcrit * se, 3),
             n = nobs(m), r2 = round(summary(m)$r.squared, 3), row.names = NULL)
}))
print(res, row.names = FALSE)
write.csv(res, "results/women_regressions.csv", row.names = FALSE)
# Sensitivity: drop each country in turn for the main coefficient in model (4)
jk <- sapply(seq_len(nrow(d)), function(i) coef(lm(spec[[4]], data = d[-i, ]))["gap"])
cat("Leave-one-out range of the gap coefficient:", round(range(jk), 3), "\n")
write.csv(data.frame(coefficient = "gap, model 4", loo_min = round(min(jk), 3), loo_max = round(max(jk), 3)),
          "results/women_leave_one_out.csv", row.names = FALSE)
# Sensitivity: exclude the Middle East and North Africa and South Asia, where female
# participation is unusually low for reasons income and accounts may not capture.
mena <- c("DZA","EGY","IRN","IRQ","JOR","LBN","MAR","TUN","SAU","ARE","PSE")
r <- d[!(d$iso3 %in% mena) & d$south_asia == 0, ]
sens <- do.call(rbind, lapply(c(3, 4), function(j) { m <- lm(spec[[j]], data = r); i <- 2
  data.frame(model = names(spec)[j], term = names(coef(m))[i], estimate = round(coef(m)[i], 3), se_hc1 = round(hc1(m)[i], 3),
             ci_low = round(coef(m)[i] - qt(.975, df.residual(m)) * hc1(m)[i], 3), ci_high = round(coef(m)[i] + qt(.975, df.residual(m)) * hc1(m)[i], 3), n = nobs(m), row.names = NULL) }))
print(sens, row.names = FALSE)
write.csv(sens, "results/women_region_sensitivity.csv", row.names = FALSE)
