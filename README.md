# HA AOD Cards

[![Release](https://img.shields.io/github/v/release/sashko2000/ha-aod-cards)](https://github.com/sashko2000/ha-aod-cards/releases/latest)
[![Validate](https://github.com/sashko2000/ha-aod-cards/actions/workflows/validate.yml/badge.svg)](https://github.com/sashko2000/ha-aod-cards/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Dashboard cards for [HA AOD Panel](https://github.com/sashko2000/ha-aod-panel), an Android app that draws a
Home Assistant dashboard on top of Samsung's Always On Display. The cards give the dashboard editor proper
fields for what the phone can draw, and render a matching dark preview in the browser.

The app also understands the built-in `gauge`, `tile`, `entities`, `heading` and `markdown` cards, so these
cards are optional. They add: units and decimals, color thresholds, battery-bar thresholds and words by sign,
all editable in the visual editor.

<img src="docs/cards.png" width="320" alt="The cards in the Home Assistant dashboard">

## Cards

| Card | Draws | Options |
|---|---|---|
| `custom:aod-ring` | ring with the value in % and a big value next to it | `entity`, `min`, `max`, `thresholds`, `side_entity`, `side_attribute`, `side_unit`, `side_decimals`, `word_positive` / `word_negative` / `word_zero` (chosen by the sign of the side value), `label` |
| `custom:aod-value` | big number with a label and an icon | `entity`, `attribute`, `name`, `icon`, `unit`, `decimals`, `thresholds` |
| `custom:aod-bars` | one thin bar per entity, 0–100 | `title`, `entities` (list of `{entity, name, state_entity}`), `low` (red, default 15), `warn` (amber, default 40). `state_entity` = `charging` makes the bar green with a flash |
| `custom:aod-text` | one line of text rendered by Home Assistant | `content` (Jinja template) |
| `custom:aod-heading` | small spaced heading | `heading` |
| `custom:aod-divider` | thin line | |

`thresholds` is a list of `{from: <number>, color: <name or hex>}`; the last matching `from` wins. Named colors:
red, amber (yellow, orange), green, blue, gray, white.

Two `aod-value` cards side by side: set `grid_options.columns: 6` on each (the layout editor does that for you).

## Install

Marketplace / HACS: add this repository as a custom repository of type Dashboard, install, reload the browser.
By hand: copy `dist/ha-aod-cards.js` to `config/www/` and add `/local/ha-aod-cards.js` as a dashboard resource
(Settings → Dashboards → Resources, type Module).

## Example

```yaml
type: custom:aod-ring
entity: sensor.house_battery_soc
side_entity: sensor.house_battery_power
word_positive: charging
word_negative: discharging
word_zero: idle
thresholds:
  - { from: 0, color: red }
  - { from: 25, color: amber }
  - { from: 50, color: green }
```

```yaml
type: custom:aod-bars
title: Devices
low: 15
warn: 40
entities:
  - { entity: sensor.battery_level_tablet, name: Tablet }
  - { entity: sensor.battery_level_phone, name: Phone, state_entity: sensor.battery_state_phone }
```

## License

MIT.

## Support

If this project saved you some time, you can buy me a coffee:

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/sashko2000)
