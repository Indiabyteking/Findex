import runpy
import unittest
from pathlib import Path

simulate = runpy.run_path(str(Path(__file__).parent / "dist/python/backtest.py"))["simulate"]


def instrument(code, sessions):
    return {"asset": code, "aliases": [code.split(".")[0]], "prices": [
        {"date": f"2024-01-{day:02}", "close": price, "volume": volume}
        for day, price, volume in sessions]}


class PortfolioTests(unittest.TestCase):
    def test_universe_uses_visible_trading_dates_and_accepts_whole_pool_orders(self):
        assets=[instrument("s"+str(i),[(1,10,1),(2,10,1),(3,10,1)]) for i in range(150)]
        assets.append(instrument("late",[(2,20,1),(3,20,1)]))
        code="""
def handle_data(ctx,data):
    if ctx.current_dt.day==1:
        assert len(ctx.securities)==150 and 'late' not in data
        assert attribute_history('late',2,df=False)['close']==[]
        for s in ctx.securities: order(s,1)
    if ctx.current_dt.day==2:
        assert len(ctx.portfolio.positions)==150 and 'late' in ctx.securities
"""
        r=simulate(code,dict(universe=True,instruments=assets,cash=2000,feeBps=0,slippageBps=0))
        self.assertEqual(len(r['trades']),150)
        self.assertEqual(r['cash'],500)

    def test_rotation_and_cash_constraint(self):
        a = instrument("000001.XSHE", [(i,10,5) for i in range(1,5)])
        b = instrument("511010.XSHG", [(i,100,5) for i in range(1,5)])
        strategy = """
def handle_data(ctx, data):
    a,b=ctx.securities
    if ctx.current_dt.day==1:
        order_target_percent(a,0.5)
        order_target_percent(b,0.5)
    if ctx.current_dt.day==2:
        assert ctx.portfolio.positions['000001'].total_amount==500
        order_target_percent(b,1)
        order_target_percent(a,0)
"""
        r = simulate(strategy,dict(instruments=[a,b],cash=10000,feeBps=0,slippageBps=0))
        self.assertEqual([t["quantity"] for t in r["trades"]],[500,50,-500,50])
        self.assertEqual([t["security"] for t in r["trades"]],[a["asset"],b["asset"],a["asset"],b["asset"]])
        self.assertEqual(r["cash"],0)
        self.assertEqual(r["holdings"],[dict(security=b["asset"],quantity=100,price=100,value=10000)])

    def test_halt_gap_and_no_future_bars(self):
        a = instrument("000001.XSHE",[(1,10,5),(2,10,0),(4,12,5)])
        b = instrument("511010.XSHG",[(i,100,5) for i in range(1,5)])
        strategy = """
def handle_data(ctx, data):
    if ctx.current_dt.day==1: order('000001',20)
    if ctx.current_dt.day==2: assert data['000001'].paused
    if ctx.current_dt.day==3:
        assert '000001' not in data
        assert attribute_history('000001',5,fields='close',df=False)['close']==[10]
        assert not ctx.portfolio.positions
    if ctx.current_dt.day==4: order('511010',1)
"""
        r=simulate(strategy,dict(instruments=[a,b],cash=1000,feeBps=10,slippageBps=10))
        self.assertEqual(len(r["trades"]),1)
        self.assertEqual(r["trades"][0]["date"],"2024-01-04")
        self.assertAlmostEqual(r["cash"],1000-20*12*1.001*1.001)
        self.assertAlmostEqual(r["cash"]+r["holdings"][0]["value"],r["metrics"]["finalValue"])

    def test_oversubscribed_cash_is_shared_and_legacy_fractional_shares_still_work(self):
        a=instrument("sz000001",[(1,10,1),(2,10,1)])
        b=instrument("sh511010",[(1,20,1),(2,20,1)])
        strategy="def handle_data(ctx,d):\n    for s in ctx.securities: order_target_percent(s,1.0)"
        r=simulate(strategy,dict(instruments=[a,b],cash=1000,feeBps=10,slippageBps=0))
        self.assertEqual([h["quantity"] for h in r["holdings"]],[49,24])
        self.assertGreaterEqual(r["cash"],0)
        r=simulate(strategy,dict(**a,cash=15,feeBps=0,slippageBps=0))
        self.assertEqual(r["holdings"][0]["quantity"],1.5)


if __name__=="__main__":
    unittest.main()
