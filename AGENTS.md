# Portfolio travel map

- Put a bright yellow pin at each listed destination on the dotted map. For a city, place the pin at the city and tint a small group of nearby land dots in its state, province, or island light orange. For example, pin Chicago and tint nearby dots in Illinois.
- Use the same light orange for all visited regions. Use the closest regional land dots when the grid has enough detail. For small islands or coastal stops with no suitable land dots, show the pin alone and leave unrelated land and water uncolored.
- Keep every pin visible whenever the dotted map is selected. The Show more/Show less button controls only the destination chips.
- For any place the owner asks to keep private, retain existing regional tint only. Omit its name, pin, chip, and timeline entry.
- Keep travel markup in `index.html` and `components/sections/travel.html` in sync. Update the regional dot path in `travel/images/world-dots.svg` when adding destinations.
- Dotted Globe uses the flat dotted map's land dots, regional colors, and destination pins. Keep them on the same data source. Rotation starts paused for visitors who prefer reduced motion and runs only while the globe is selected and in view.
- Keep the globe usable by mouse, touch, and keyboard. Dragging takes over from automatic rotation for the duration of the gesture, and the play and pause icons retain accessible names.
