# Synthetic demonstration, not historical evidence or published replication
# install.packages("fixest")
library(fixest)
set.seed(2027)
d <- expand.grid(id=1:100, year=2000:2009)
d$treated <- as.integer(d$id <= 50)
d$post <- as.integer(d$year >= 2005)
d$exposure <- d$treated * d$post
unit <- rnorm(100)
d$y <- unit[d$id] + .2*(d$year-2000) + 2*d$exposure + rnorm(nrow(d))
m <- feols(y ~ exposure | id + year, data=d, cluster=~id)
print(summary(m))
event <- feols(y ~ i(year, treated, ref=2004) | id + year, data=d, cluster=~id)
print(summary(event))
# True simulated effect = 2. Sampling noise causes deviations.
# Parallel trends is built into this data-generating process, not established for real data.
