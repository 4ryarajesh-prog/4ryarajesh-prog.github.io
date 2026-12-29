# Colonial Institutions Project: design-stage Monte Carlo
# Run from the repository root:  Rscript scripts/04-colonial-framework.R
# STATUS: SIMULATION. No historical data are used and nothing here is evidence
# about India. The question is methodological: if land tenure has NO true effect,
# how often would a naive persistence regression report one at the 5% level?
set.seed(1793)
n <- 150; reps <- 400
one <- function(range) {
  xy <- cbind(runif(n), runif(n)); D <- as.matrix(dist(xy))
  if (range > 0) { L <- t(chol(exp(-D / range) + diag(1e-8, n)))
    tr <- as.numeric(L %*% rnorm(n) > 0); y <- as.vector(L %*% rnorm(n))
  } else { tr <- rbinom(n, 1, .5); y <- rnorm(n) }
  if (sum(tr) < 5 || sum(tr) > n - 5) return(c(NA, NA, NA))
  X <- cbind(1, tr); B <- solve(crossprod(X)); b <- B %*% crossprod(X, y); e <- as.vector(y - X %*% b)
  U <- X * e; adj <- n / (n - 2)
  hc <- sqrt((adj * B %*% crossprod(U) %*% B)[2, 2])
  K <- pmax(1 - D / .3, 0)                     # Bartlett kernel, cutoff 0.3
  v <- (adj * B %*% (t(U) %*% K %*% U) %*% B)[2, 2]; con <- if (v > 0) sqrt(v) else NA
  X2 <- cbind(1, tr, poly(xy[, 1], 2), poly(xy[, 2], 2), xy[, 1] * xy[, 2]) # quadratic trend surface
  B2 <- solve(crossprod(X2)); b2 <- B2 %*% crossprod(X2, y); e2 <- as.vector(y - X2 %*% b2)
  h2 <- sqrt((n / (n - ncol(X2)) * B2 %*% crossprod(X2 * e2) %*% B2)[2, 2])
  abs(c(b[2] / hc, b[2] / con, b2[2] / h2)) > 1.96
}
out <- do.call(rbind, lapply(c(0, .05, .1, .2, .4), function(r) {
  z <- replicate(reps, one(r))
  data.frame(spatial_range = r, reject_robust = round(mean(z[1, ], na.rm = TRUE), 3),
             reject_conley = round(mean(z[2, ], na.rm = TRUE), 3),
             reject_trend_surface = round(mean(z[3, ], na.rm = TRUE), 3), usable_reps = sum(!is.na(z[1, ])))
}))
print(out, row.names = FALSE)
write.csv(out, "results/colonial_false_positive_rates.csv", row.names = FALSE)
