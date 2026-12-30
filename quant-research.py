"""Synthetic quantitative experiments; no external dependencies."""
import math
seed = 42
def uniform():
    global seed
    seed = (1664525 * seed + 1013904223) % 2**32
    return (seed + .5) / 2**32
def normal():
    return math.sqrt(-2*math.log(uniform()))*math.cos(2*math.pi*uniform())
def factor(beta=1.2, noise=.04, n=120):
    global seed
    seed=42
    rows=[]
    for _ in range(n):
        x=.04*normal()
        rows.append((x,beta*x+noise*normal()))
    mx=sum(x for x,y in rows)/n
    my=sum(y for x,y in rows)/n
    xx=sum((x-mx)**2 for x,y in rows)
    b=sum((x-mx)*(y-my) for x,y in rows)/xx
    a=my-b*mx
    se=math.sqrt(sum((y-a-b*x)**2 for x,y in rows)/(n-2)/xx)
    return b,se,(b-1.96*se,b+1.96*se)
def expected_loss(exposure,pd,lgd):
    return exposure*pd*lgd
def did(trend=0):
    return (27+trend-20)-(22-20)
if __name__=='__main__':
    print('Factor estimate, SE, interval:',factor())
    print('Expected loss:',expected_loss(10_000_000,.03,.45))
    print('DiD estimate:',did())
    assert abs(expected_loss(10_000_000,.03,.45)-135000)<1e-8
    assert did(2)==7
