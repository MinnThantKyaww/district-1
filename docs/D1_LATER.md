# District 1: to fix after D2 is finished (noted 2026-12-22)

The user asked to finish D2 first and fix District 1 afterwards. Things noticed so far on the D1 side:

## Glass
- The shared tower glass (`glassMaterial` in marina.js) was made mirror glass on 2026-12-22. It covers Marina IFC, Nexus, Le Meridien, The Waterfront, Vietcombank, Hilton, Lotte's dark glass, The Landmark and the far skyline. Look at it again tower by tower when D1 is done properly.
- Vietcombank Tower reads pale silver from below. Compare with photos (the real one is a light blue-grey glass shaft).
- The Marina LED tower shows a faint star at sunset: its LED wall comes on before dark.
- Far towers with plain window pictures (far.js `facade`) are still matte.

## Other
- In this three.js version, every material that relies on the shared sky reflection ignores its own envMapIntensity. Other D1 metal and glass (Lotte, cafés, shopfronts) may need the same mirror-map treatment.
- No full D1 area QA (1-area-qa) has been run yet.
