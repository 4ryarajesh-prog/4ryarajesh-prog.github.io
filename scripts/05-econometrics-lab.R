# Econometrics Laboratory: base R companion to econometrics.html
# Run from the repository root:  Rscript scripts/05-econometrics-lab.R
# STATUS: SIMULATION. Every dataset is generated below; true parameters are known.
set.seed(2027)
show <- function(t, est, truth) cat(sprintf("%-46s estimate %7.3f   truth %7.3f\n", t, est, truth))
rec <- list(); keep <- function(t, e, tr) { show(t, e, tr); rec[[length(rec) + 1]] <<- data.frame(demonstration = t, estimate = round(e, 3), truth = tr) }
# 1. OLS and omitted variable bias
n <- 5000; w <- rnorm(n); x <- .7 * w + rnorm(n); y <- 1 * x + 1.5 * w + rnorm(n)
keep("OLS, confounder omitted", coef(lm(y ~ x))["x"], 1)
keep("OLS, confounder included", coef(lm(y ~ x + w))["x"], 1)
# 2. Difference-in-differences
u <- 400; d <- expand.grid(id = 1:u, t = 0:1); d$tr <- as.integer(d$id <= u / 2); fe <- rnorm(u)
did <- function(slope) { d$y <- fe[d$id] + d$tr + .5 * d$t + slope * d$tr * d$t + 2 * d$tr * d$t + rnorm(nrow(d), 0, .5)
  coef(lm(y ~ tr * t, d))["tr:t"] }
keep("DiD, parallel trends hold", did(0), 2)
keep("DiD, treated group trending up by 1", did(1), 2)
# 3. Instrumental variables: Wald estimator, strong and weak first stage
iv <- function(pi, n = 500) { z <- rnorm(n); v <- rnorm(n); x <- pi * z + v; y <- x + .8 * v + rnorm(n, 0, .6); c(iv = cov(z, y) / cov(z, x), ols = cov(x, y) / var(x)) }
s <- replicate(1000, iv(.5)); w <- replicate(1000, iv(.05))
keep("OLS with endogenous regressor (median)", median(s["ols", ]), 1)
keep("IV, strong instrument (median)", median(s["iv", ]), 1)
keep("IV, weak instrument (median)", median(w["iv", ]), 1)
cat("IV interquartile range, strong:", round(IQR(s["iv", ]), 3), " weak:", round(IQR(w["iv", ]), 3), "\n")
# 4. Fixed effects
g <- 200; tt <- 8; id <- rep(1:g, each = tt); a <- rnorm(g); x <- a[id] + rnorm(g * tt); y <- x - 2 * a[id] + rnorm(g * tt)
keep("Pooled OLS, correlated unit effects", coef(lm(y ~ x))["x"], 1)
dm <- function(v) v - ave(v, id); keep("Fixed effects (within)", coef(lm(dm(y) ~ dm(x) - 1))[1], 1)
# 5. Event study around a common date, omitted period -1
p <- expand.grid(id = 1:400, k = -5:5); p$tr <- as.integer(p$id <= 200); f <- rnorm(400)
p$y <- f[p$id] + .1 * p$k + ifelse(p$k >= 0, .4 * (p$k + 1), 0) * p$tr + rnorm(nrow(p), 0, .5)
ks <- c(-5:-2, 0:5); L <- sapply(ks, function(j) p$tr * (p$k == j)); colnames(L) <- paste0("k", ks)
within2 <- function(v) v - ave(v, p$id) - ave(v, p$k) + mean(v)   # balanced panel, so this is exact
cf <- coef(lm(within2(p$y) ~ apply(L, 2, within2) - 1)); names(cf) <- ks
keep("Event study, k = -3 (no effect yet)", cf["-3"], 0)
keep("Event study, k = 5 (dynamic effect)", cf["5"], 2.4)
write.csv(do.call(rbind, rec), "results/econometrics_lab_checks.csv", row.names = FALSE)
