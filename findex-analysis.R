# Reproducible descriptive analysis of World Bank Global Findex
# install.packages("jsonlite")
library(jsonlite)
country <- "IND"
get_series <- function(sex) {
 url <- paste0("https://api.worldbank.org/v2/country/",country,"/indicator/FX.OWN.TOTL.",sex,".ZS?format=json&per_page=100")
 x <- fromJSON(url)[[2]]
 stopifnot(is.data.frame(x), all(c("date","value") %in% names(x)))
 data.frame(year=as.integer(x$date), value=as.numeric(x$value))
}
f <- get_series("FE"); m <- get_series("MA")
names(f)[2] <- "women_pct"; names(m)[2] <- "men_pct"
d <- merge(f,m,by="year"); d <- d[complete.cases(d),]
stopifnot(nrow(d)>0)
d$gap_pp <- d$men_pct-d$women_pct
d <- d[order(d$year),]
print(d)
write.csv(d,"findex-india.csv",row.names=FALSE)
plot(d$year,d$women_pct,type="b",ylim=c(0,100),xlab="Survey year",ylab="Account ownership (%)",col="firebrick")
lines(d$year,d$men_pct,type="b",col="gray40")
legend("bottomright",c("Women","Men"),col=c("firebrick","gray40"),lty=1,pch=1)
# Descriptive national survey estimates; no causal identification.
