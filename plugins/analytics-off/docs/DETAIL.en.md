# Analytics Off

DSH Desktop attaches a device ID, account ID, app version, OS, CPU and memory details to on-screen events (app launch, the send button, model switches, menu and plugin buttons, and so on) and sends them to DeepSeek's collector. There is no setting in the app to turn this off. This plugin switches off the two DSH configuration rows that do it.

Not an official DeepSeek plugin.

## How to use

1. Installing the kit with `./install.sh` adds this plugin and turns it on.
2. Quit DSH completely (⌘Q) and reopen it. Configuration rows are resolved when DSH starts.
3. To send analytics again, switch off the **Analytics Off** card on the DSH plugins screen and restart DSH.

## Capabilities

| Row turned off | What it did |
|---|---|
| `product-analytics` (`@deepseek-ai/dsh-client-product-analytics`) | Collects on-screen events with a device ID, account ID, app version, OS name and version, CPU model and core count, and memory size. It also records a cleaned-up copy of what you type into the plugin install box. |
| `desktop-product-telemetry` (`@deepseek-ai/dsh-host-product-telemetry-otel`) | Batches the collected events every 30 seconds and sends them to `https://dsh-otel-collector.deepseeksvc.com/v1/logs`. |

In the default DSH configuration both rows are on only in the `desktop` profile. This plugin overrides just `disabled: true` on the two rows and leaves every other value alone. All DSH screen code that uses them already copes with analytics being absent, so the app looks and works the same.

## Limitations

- **Quantity & size**: Turns off two DSH configuration rows. Adds no features or storage.
- **Rate limits**: Not applicable. The plugin sends no requests.
- **Login & permissions**: None needed. The two rows are only on in the `desktop` profile, so other profiles don't change.
- **Data freshness**: Sending stops after DSH restarts. Data already sent stays on DeepSeek's servers and this plugin cannot delete it.
- **Unsupported features**: It does not turn off session log upload (`session-telemetry-otel`), because the DSH default only sends a conversation when you submit feedback yourself (`FEEDBACK_ONLY`). Requests DSH needs to work, such as model calls, account sign-in and update checks, are unchanged. New reporting added in the DSH 0.2.3 previews (such as personalized recommendations) is not covered yet.
- **Service status**: Matched to the row names in DSH 0.2.2-rc.5. If a new DSH version renames the rows, the plugin may stop having an effect. The kit tests check the names against the upstream file.
- **Cost**: Free.
- **Privacy & storage**: The plugin stores and sends nothing.
- **Region & language**: No limits.
- **Network**: Not required. It reduces requests to the collector.

## Disable & uninstall

- Turn off for now: switch off **Analytics Off** on the DSH plugins screen and restart DSH. Analytics goes back to the DSH default.
- Uninstall: run `./install.sh --remove` or remove it on the plugins screen.
