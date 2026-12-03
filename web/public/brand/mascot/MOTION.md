# ORACLE — motion note (B4)

ORACLE moves like a machine: short, exact, then still. Only the win overshoots. Nothing loops except the blink.

| Motion | Duration | Easing | Trigger | What moves |
|---|---|---|---|---|
| Blink | 120 ms | ease-in-out | every 3–5 s, random | eyes to a 3-unit bar and back |
| Scan sweep | 600 ms | linear | once per saved digit | cyan scan line from the top to the bottom of the screen |
| Swallow | 480 ms | ease-in, then a 2-unit squash | digit saved | card sinks into the slot (280 ms), body squashes (200 ms), lights blink green twice |
| Wobble | 400 ms | ease-in-out, ±2° | hover | whole figure, pivot at the tread centre |
| Glitch | 80 ms | steps(2) | error | head shifts −4 then +3 units with static, then the confused face |
| Win | 220 ms + 800 ms | cubic-bezier(0.2, 1.4, 0.4, 1); confetti ease-out | boss win | arms up, antenna spark pops, confetti |

Confetti: 10 px squares, 2 px ink line, magenta, yellow, blue, green.

Reduced motion: no wobble, glitch, squash, overshoot or confetti. Faces swap instantly; the scan line jumps to its end state.

Files: `gif/oracle-*.gif` (25 fps, 256 px, lavender field) and `gif/oracle-swallow-sprite.png`, `gif/oracle-win-sprite.png` with frame maps in the matching `.json`.
