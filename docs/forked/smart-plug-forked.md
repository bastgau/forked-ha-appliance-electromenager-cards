# Smart plug (forked): Simple Timer

`custom:appliance-smart-plug-forked-card` is the upstream smart plug card (`custom:appliance-smart-plug-card`) **plus** a duration slider and a turn-off time for a timer of the [Simple Timer](https://github.com/ArikShemesh/ha-simple-timer) integration. Every upstream option works unchanged (`switch`, `icon`, `indicators`, `power`, `energy`, `illustration_size`, `title_layout`…).

When the plug is **on** (or in standby) and `timer` is set, a **duration tile** appears first among the tiles of the card (same look as the power / energy tiles) and an **end-time line** appears under the status:

- **Duration** tile (always the **first** tile, full width, two lines: a full-width slider with a 16 px round thumb, then the icon, the label and the value, e.g. `Duration : 120 min`): the value and a slider (minutes). Releasing it starts the timer with that duration (`simple_timer.start_timer` with the `entry_id` read from the Runtime sensor attributes, `duration` and `unit: min`; `entity_id` is used if the attribute is missing). While a timer is **running** (or paused), the slider follows the **remaining time** (computed from `timer_finishes_at`, refreshed every 5 s; the range grows if the remaining time exceeds `timer_max`). Without a running timer it shows the chosen value, remembered per timer **in the browser** (the integration has no number entity for the duration).
- **Turns off at**: a line under the status (`Turns off at 2026-11-28 17:51`), read from the `timer_finishes_at` attribute of the timer sensor. Shown only while a timer is running.

Nothing is shown when the plug is off or when `timer` is not set. When the plug goes **off**, the remembered duration is forgotten: the slider starts again from `timer_default` the next time the plug is on.

```yaml
type: custom:appliance-smart-plug-forked-card
switch: switch.device_smart_usb_0xa4c1380936b9d9b1_l1
timer: sensor.<name>_runtime_<id>   # the "Runtime" sensor of the Simple Timer instance
icon: mdi:cellphone-charging
indicators: led,bolt,ring,flow
timer_min: 5
timer_max: 240
timer_default: 120
```

| Option | Description |
|---|---|
| `timer` | The **Runtime** sensor of a Simple Timer instance (`sensor.<name>_runtime_<id>`). Its `timer_finishes_at` attribute gives the end time. |
| `timer_min` / `timer_max` / `timer_step` | Slider range in minutes. Defaults **5** / **240** / **1**. |
| `timer_default` | Duration used until one is chosen. Default **120**. |
| `timer_format` | Format of the end time: tokens `YYYY` `MM` `DD` `HH` `mm`. Default `YYYY-MM-DD HH:mm`. |

Not verified against a real Simple Timer: the behaviour of `start_timer` when a timer is already running. The call (`entry_id`, `duration`, `unit`) follows the one made by the integration's own `timer-card` (v1.9.0).
