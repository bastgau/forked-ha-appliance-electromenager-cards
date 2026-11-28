# Smart plug (forked): Simple Timer

`custom:appliance-smart-plug-forked-card` is the upstream smart plug card (`custom:appliance-smart-plug-card`) **plus** a duration slider and a turn-off time for a timer of the [Simple Timer](https://github.com/ArikShemesh/ha-simple-timer) integration. Every upstream option works unchanged (`switch`, `icon`, `indicators`, `power`, `energy`, `illustration_size`, `title_layout`…).

When the plug is **on** (or in standby) and `timer` is set, two **tiles** appear with the other tiles of the card (same look as the power / energy tiles):

- **Duration** tile (always the **first** tile, full width, laid out as a row: icon, label, slider, value): the value and a slider (minutes). Releasing it starts the timer with that duration (`simple_timer.start_timer` with `entity_id` = the timer and `duration` in minutes). The chosen value is remembered per timer **in the browser** (the integration has no number entity for the duration).
- **Turns off at** tile (always right after the duration tile, before the power tile): the end time, read from the `timer_finishes_at` attribute of the timer sensor (`—` when no timer is running).

Nothing is shown when the plug is off or when `timer` is not set.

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

Not verified against a real Simple Timer: that `start_timer` accepts an `entity_id` of the Runtime sensor and takes `duration` in minutes (as written in the integration's `services.yaml`), and its behaviour when a timer is already running.
