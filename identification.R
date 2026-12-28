# Synthetic identification examples; no empirical claims
set.seed(2027)
n <- 250
u <- rnorm(n); z <- rnorm(n); x <- z + u + rnorm(n)
y <- x + 2*u + rnorm(n)
print(summary(lm(y ~ x)))
print(cov(z,y)/cov(z,x))
print(summary(lm(x ~ z)))
# DiD with differential trend
p <- expand.grid(group=0:1,time=0:7)
p$post <- as.integer(p$time >= 4)
p$y <- 10+p$time+2*p$group+0.5*p$group*p$time+4*p$group*p$post
q <- subset(p,time %in% c(3,4))
print(coef(lm(y ~ group*post,data=q)))
# Expected interaction = 4.5, true effect = 4.
