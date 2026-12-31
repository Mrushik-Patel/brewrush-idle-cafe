# BrewRush café-first direction (owner decision, 31 December 2026)

The owner's new direction supersedes city-business sections of the prior blueprint. The product is a single growing café business, not a factory/real-estate/city builder. Keep a richly detailed, lively, scrollable urban backdrop (buildings, trees, traffic, sidewalks, daylight), original visual identity, and actual café operation. Keep real-player, opt-in, read-only visits to individual cafés. Do not add unrelated empire mechanics, fake players, paid services, compulsory ads, or public releases.

## Development milestones

| Café stage | Build cost | Customers served | Espresso level | Real construction time |
|---|---:|---:|---:|---:|
| Street Cart | Initial | 0 | 1 | Initial |
| Cozy Café | $18,000 | 200 | 10 | 30 min |
| Terrace Café | $110,000 | 1,500 | 15 | 50 min |
| Artisan Café | $550,000 | 6,000 | 25 | 8 hours |
| Flagship Café | $2,200,000 | 18,000 | 40 | 24 hours |

One project at a time. Cash charged at start, absolute deadline in the local save, completion credited once. Continue serving during construction; closing the app doesn't pause the deadline. There is no paid/advertising completion shortcut. Small equipment and decor purchases retain their existing upgrade feedback; the structural projects are timed. Device clock rollback cannot make elapsed time negative; the client-local clock is not tamper-proof multiplayer economic authority.

The first café has realistic equipment, customers, and cash from service. The café itself expands into indoor seating, outdoor terrace with actual seat anchors, bakery wing and premium upper-level lounge architecture. The city has decorative blocks only: no factory plots, construction of other properties, investors, supply contracts or old passive cash. New players see one spatial café and visit other player cafés, not city portfolios. Future steps: actual recipe crafting/ingredient management without compulsory stop, richer staff jobs/training, regular/VIP orders, review and satisfaction/reputation, custom furnishings/flooring/lighting, bakery and signature menus, catering, seasonal events and durable rewards. The upper lounge is a visual structure initially; additional playable interior routing is still a future improvement.

## Preserve previous development and saves

Git branch `archive/v9.2-empire` references exact verified V9.2 `49f961f96941cfa139bc44aee6262981efe49200`. The working branch remains `development/street-cart-p1`. Old locations, snapshots, factories, contract/stock records, purchased currency and settings remain stored; no automatic deletion or cash confiscation. On the first café-first launch merge strongest acquired equipment/staff/upgrades into the highest previously owned café stage and keep the original active café record; paid legacy construction is grandfathered into the queue-capacity benefit; prior empire functionality is intentionally dormant in the new UI/economy. Existing old cash remains available, but future construction still requires service gates and timers. No old branch ongoing passive pay, old investor rewards, retired factory/property missions or mandatory ads. New missions retain previous identifiers for already claimed rewards.

## Economy acceptance

Prices and multipliers now capped by café stage; arrival demand is bounded, offline cash capped per stage, daily cash bounded. An optimistic deterministic 25-minute fresh-player simulation (fully served arrivals, selected reinvestment, no ads/mission/daily rewards) produces 327 orders, $9,671 gross café revenue and $3,131 remaining cash; first Cozy Cafe build starts around minute 83 and completes at 113. This is not actual measured retention or guaranteed playtime. No confiscating legacy cash. The same simulation's 57.6 hours of perfectly continuous active service reaches completed flagship; ordinary sessions are slower. Future tuning should use real device fresh-save session metrics and not gate on purchases or ads.

## V10.1 owner clarification: café branches, not a city-management game
The original café remains the starting location. Grow it to Terrace Café and serve 4,000 customers to construct Market Square Café ($180,000, 8 hours); grow the original to Artisan and serve 12,000 customers to construct Garden District Café ($900,000, 24 hours, Market Square owned first). Construction starts in Build → My café branches (or the My cafés header), cost is paid once, and the completed branch opens as a new Cozy Café with independent equipment, staff, décor, construction and installation jobs. Wallet and aggregate customer milestones are shared. Manage a branch at any time; only the managed café earns service income, to avoid the previous runaway economy. The owned branches have their own readable façade nameboards. No factories, investors, property or generic city-building are reactivated. 
Furniture/decor, beans shelves and boiler installations now take 2–30 minutes by upgrade and level. The purchase is charged once, the visible upgrade and benefit happen when its persisted deadline elapses, and a branch can be revisited after closing/reopening. Station level-ups and staff hires remain instant. 
The online game checks the real server at startup and periodically, blocks controls and processing while disconnected, and offers reconnect. Construction uses saved absolute deadlines so closing the game does not stop it. Previously earned progress remains local; closed-game idle rewards are retained. This is service-connectivity gating, not yet global internet hosting or authoritative cloud save/security. Local testing requires `node server/dev.mjs`, not Python's static server.
Friends: real shared cafés are opt-in and read-only; save a cafe code to your local Friends list, or share your current branch snapshot with a friend. Three distinctly labelled server-provided demo cafés (cart, terrace, garden-style rooftop) have different real 3D layouts and equipment. Demos are never inserted into the real player directory. There is no fake player identity or claim of real online activity. Public global hosting remains separate and not deployed.
