# Thủ Thiêm outdoor route | 20 December 2026

From the Galleria and Ba Son landing to the main SKY LED waterfront. Buildings, District 1, delivery gameplay and inland blocks were excluded. Cameras refer to the project views or local coordinates in metres.

| Area | Check | Result |
| --- | --- | --- |
| Ba Son park and river walk | garden, street, ROAD and WALK centre lines | 97 road and 95 walk samples had ground. Three road hits are the layered bend in bank.js. |
| White blanket | 217, 68 | Clear in overhead captures. Foliage still frames the lawn. |
| D-Joy | djoy and N12 gate | Rode 12.6 m through the gate. |
| Purple picnic | 134.5, 309 | Bike approach stopped short of the blanket. Torso angles and hand supports vary by model. |
| Waterbus | pier and ramp | Bike stayed on the upper landing. 331 gangway samples reached the dock continuously. |
| Riverstage and temple | stage, temple, eastbound from 79, 478 | Rode 12.8 m across the temple approach. |
| Sunflowers | park and z 442.1 | All five crossing centre lines sampled. Rode 13.2 m through one. Nine visitors now stand on the soil at the side. |
| Kite lawn | 95, 541 | Checked blanket and basket overhead. |
| SKY LED | skyled and promenade | 124 ground samples. Three trunks moved onto grass. No tall planted instances remained in the checked paving strip. |

The 342 vertical samples use visible opaque static non-instanced geometry from 2.1 m down. They do not test moving traffic, overhead structures or every possible collision. Six short forward bike runs were tested individually. A continuous full-route ride and every off-path corner remain unverified. The general spacing scan flagged close plant pairs near the pier and Riverstage. Their crowns can overlap. No blanket removal of trees was applied.

## Desktop captures

Headless Edge at 1280 × 720. FPS is specific to the test machine. The first overview pass preceded the sunflower changes. The close-up pass preceded the final tree move. The final waterfront pass supersedes the earlier promenade and SKY LED views.

The final pass ran alongside the live preview. Garden, street and stage dropped to 1–2 FPS in some samples. These results need an isolated performance retest. All three capture runs reported zero console errors.

| Pass | View | Light | FPS | Draw calls | Triangles |
| --- | --- | --- | ---: | ---: | ---: |
| qa | djoy | day | 17 | 3347 | 21087878 |
| qa | pier | day | 13 | 4547 | 25462686 |
| qa | temple | day | 21 | 2264 | 18506667 |
| qa | park | day | 20 | 2611 | 21126788 |
| qa | skyled | day | 26 | 1708 | 13306386 |
| qa | djoy | sunset | 16 | 3384 | 20913548 |
| qa | pier | sunset | 14 | 4457 | 25123021 |
| qa | temple | sunset | 22 | 2361 | 19128553 |
| qa | park | sunset | 22 | 2697 | 21846958 |
| qa | skyled | sunset | 28 | 1756 | 13495549 |
| qa | djoy | night | 19 | 3368 | 20829986 |
| qa | pier | night | 14 | 4414 | 24790208 |
| qa | temple | night | 22 | 2350 | 19128138 |
| qa | park | night | 22 | 2662 | 21391843 |
| qa | skyled | night | 29 | 1746 | 13449486 |
| last | picnic | day | 26 | 1556 | 17194614 |
| last | path | day | 18 | 2497 | 22818224 |
| last | white | day | 25 | 1326 | 14831486 |
| last | gate | day | 16 | 3426 | 26437790 |
| last | dock | day | 18 | 2520 | 14416147 |
| last | walkway | day | 25 | 1463 | 11541272 |
| last | kite | day | 25 | 1237 | 10981276 |
| last | templepath | day | 20 | 2258 | 18675122 |
| last | park | day | 20 | 2656 | 21043527 |
| last | picnic | sunset | 27 | 1643 | 16991168 |
| last | path | sunset | 19 | 2513 | 22506886 |
| last | white | sunset | 31 | 1426 | 15586405 |
| last | gate | sunset | 18 | 3568 | 27372235 |
| last | dock | sunset | 20 | 2646 | 15353666 |
| last | walkway | sunset | 30 | 1475 | 11513663 |
| last | kite | sunset | 32 | 1269 | 11066772 |
| last | templepath | sunset | 21 | 2266 | 18525363 |
| last | park | sunset | 21 | 2708 | 21748347 |
| last | picnic | night | 28 | 1606 | 16791902 |
| last | path | night | 21 | 2505 | 22345211 |
| last | white | night | 32 | 1401 | 15575092 |
| last | gate | night | 17 | 3592 | 27429375 |
| last | dock | night | 22 | 2569 | 14688427 |
| last | walkway | night | 31 | 1492 | 11630114 |
| last | kite | night | 31 | 1252 | 10980365 |
| last | templepath | night | 21 | 2264 | 18487429 |
| last | park | night | 21 | 2658 | 21014242 |
| shore | walkway | day | 21 | 1388 | 11181492 |
| shore | skyled | day | 20 | 1740 | 13706341 |
| shore | street | day | 10 | 2932 | 27263181 |
| shore | garden | day | 2 | 7162 | 49018814 |
| shore | stage | day | 17 | 2176 | 16584095 |
| shore | walkway | sunset | 23 | 1443 | 11381831 |
| shore | skyled | sunset | 18 | 1738 | 13427572 |
| shore | street | sunset | 1 | 2445 | 23816593 |
| shore | garden | sunset | 7 | 7084 | 48198381 |
| shore | stage | sunset | 1 | 2033 | 14931052 |
| shore | walkway | night | 26 | 1483 | 11480388 |
| shore | skyled | night | 23 | 1744 | 13429369 |
| shore | street | night | 15 | 2858 | 26144728 |
| shore | garden | night | 7 | 6981 | 47691172 |
| shore | stage | night | 16 | 2241 | 16800589 |

## 2026-12-20 D2 road and tree follow-up
- User screenshot near the sunflower park. Four lamps aligned to the station crossed road 579. tallposts.js and main.js now use the road centre and paved verge at y 0.46. Four bases measured 1.30 m beyond asphalt. roadlight.js checks the painted bank road too. centralpark.js computes sapling clearance at final z. Three additional lamp and three tree encroachments cleared.
- Five tracks across three roads, 2500 samples. The eastern bank road ends at the Galleria hedge near (340,157), outside the through route. Left its frontage intact. Two automated runs covered 420 m each on way 579 without falling. Day, sunset, night road captures had no console errors.
- streets.js reduces paving depth bias and sets roots at pit soil height. plants.js extends D2 distant park tree bases below ground. Build passed and the in-app day park view loaded. The exact distant tree in the second comment could not be identified. Night and ride tests predate this last tree adjustment.

## D2 scooter contact follow-up

Checked the Ba Son approach and adjacent road joins at 10,625 centre and lane positions. At 38 positions, the surface beneath a tyre was more than 2.5 cm above the surface beneath the scooter centre. At low speed, each tyre now samples its own support so the bike can settle across a seam or kerb. The bank traffic also follows the asphalt ribbon at the station bend.

The build passed. Twelve stationary tyre checks passed on level asphalt, seams and kerbs in both directions. The outdoor route review covers the two-way river-road ride, D-Joy, the waterbus approach, Riverstage and temple paths, sunflower crossings, picnic areas and the SKY LED promenade. Performance in heavier views remains a separate check.

The sunset browser check reported zero console errors. All four tested stops cleared the sampled pavement. On the two road joins and the level road, the measured gaps were 5–7 mm. At a sharp kerb transition, the front tyre's lowest point was over the lower road while the front axle sample was over the kerb. The exact camera and road position from the report could not be recovered.

## D2 closeout

A scripted ride covered 788 m from the Galleria approach to the SKY LED waterfront without a crash or reset. The successful run followed the centre of the road. Two lane-following attempts stalled with traffic held in place by the test. This verifies a continuous route through the scene. It leaves driving with live traffic and off-path corners unverified.

The 1280 × 720 headless Edge session reported zero console errors. It measured 1.4 FPS in the garden, 11.9 FPS on the main street, 18.4 FPS at Riverstage, and 22.5 FPS at SKY LED. The garden was sampled first after the ride. These measurements identify views to profile on the desktop and do not measure the visible game session.

No route blocker was found for the D2 outdoor pass. Desktop performance and the previously noted tree and sharp-kerb checks remain follow-ups.
