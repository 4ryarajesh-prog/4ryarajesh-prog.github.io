# install.packages("jsonlite")
library(jsonlite)
ids <- c("NY.GDP.PCAP.KD","SL.TLF.CACT.FE.ZS","FX.OWN.TOTL.FE.ZS","FB.CBK.BRCH.P5","FB.ATM.TOTL.P5")
countries <- c("IND","CHN","GBR","BGD","PAK","LKA","NPL")
get_data <- function(c,i) {
 x <- fromJSON(paste0("https://api.worldbank.org/v2/country/",c,"/indicator/",i,"?format=json&per_page=100"))[[2]]
 if (!is.data.frame(x)) return(NULL)
 data.frame(indicator=i,country=c,year=as.integer(x$date),value=x$value)
}
d <- do.call(rbind,lapply(ids,function(i) do.call(rbind,lapply(countries,function(c) get_data(c,i)))))
d <- d[!is.na(d$value),]
write.csv(d,"worldbank-observations.csv",row.names=FALSE)
# Descriptive data only; no causal estimates.
