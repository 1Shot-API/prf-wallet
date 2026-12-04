# @1shotapi/ows-provider

EIP-1193 provider for **Host Layer** applications using an OWS-compatible Branding Layer iframe.

Embed your branding iframe, get `proxy.ethereum` for viem/ethers/wagmi, and call custom wallet RPC via `proxy.rpc()`.

## Install

```bash
npm install @1shotapi/ows-provider
```

Your host app must also have a Branding Layer iframe running [`OWSWallet`](https://github.com/1Shot-API/open-wallet/tree/main/packages/ows-wallet-utils) from `@1shotapi/ows-wallet-utils`.

For SD-JWT VC presentation building and crypto helpers, import from `@1shotapi/ows-types`. Use `verifySdJwtVcPresentation` from this package for host-side verification.

## Quick start

```typescript
import { OWSProxy } from "@1shotapi/ows-provider";
import { createWalletClient, custom } from "viem";

const container = document.getElementById("wallet")!;
const proxy = await OWSProxy.create(container, "https://wallet.example.com");

const accounts = await proxy.ethereum.request({ method: "eth_requestAccounts" });

const client = createWalletClient({
  transport: custom(proxy.ethereum),
});
```

### Custom wallet RPC

```typescript
const status = await proxy.rpc<{ connected: boolean }>("getStatus");
```

Returns an `OwsUnimplementedError` (from `@1shotapi/ows-types`) if the Branding Layer did not register that method.

### Analytics (`proxy.analytics`)

Branding publishes product events over Postmate (`ows:analytics`). OWS types only the required base fields (`eventId`, `timestamp`, `hostDomain`, `name`); branding may attach additional properties. Hosts receive the **full** object and can narrow on `name` (per branding docs).

```typescript
proxy.analytics.on((event) => {
  // event.name, event.hostDomain, event.timestamp, event.eventId + extras
  console.log(event);
});

proxy.analytics.on("TransactionSubmitted", (event) => {
  // filter by branding-defined name string
});
```

OWS does not ship Google Analytics or define a product event catalog.

## API

### `OWSProxy.create(container, walletUrl, options?)`

| Option | Description |
|--------|-------------|
| `name` | iframe `name` attribute (default `ows-wallet`) |
| `classList` | CSS classes on iframe at creation |
| `walletSizeX` / `walletSizeY` | Preferred visible panel size in CSS pixels (default 360×600). Branding scales to this; it does not request its own size. |
| `presentationMode` | `flyout` (default) or `inline` — fixed for this proxy instance |
| `allowLocalAccess` | When true, add `local-network-access` / `loopback-network` to iframe `allow` (default `false`) |

### Presentation (flyout / drawer vs inline)

`ows-provider` styles the **host container** passed to `create()`. The iframe fills that container (`width/height: 100%`). **Never reparent the iframe after create** — Postmate messaging breaks. To switch presentation, `destroy()` and create a new proxy against the desired container.

In **flyout** mode, if the host viewport is narrower than `walletSizeX + 32px` (16px margin on each side), the panel opens as a **full-screen drawer** with a bottom wipe open / wipe-down close. Otherwise it shows as a flyout at the configured size (no clamping), in the lower-right corner unless the host moves it (see [Flyout position](#flyout-position)). Short-but-wide desktop windows keep the flyout — drawer is for narrow / phone-like widths.

```typescript
import { EWalletPresentationMode, OWSProxy } from "@1shotapi/ows-provider";

// Flyout or drawer (auto): collapsed until showWallet()
const flyout = await OWSProxy.create(flyoutSlot, walletUrl, {
  presentationMode: EWalletPresentationMode.Flyout,
  walletSizeX: 360,
  walletSizeY: 600,
});
flyout.showWallet();

// Inline: always visible, fills create() container (size the mount yourself)
const inline = await OWSProxy.create(previewSlot, walletUrl, {
  presentationMode: EWalletPresentationMode.Inline,
});
```

| Mode | Container | show / hide |
|------|-----------|-------------|
| `flyout` | Usually off-page / body child | Wide viewport → lower-right flyout (movable, see below); narrow → full-screen drawer wipe; hide collapses |
| `inline` | Page slot (sidebar, preview) | Show = fill; hide = no-op |

#### Flyout position

The flyout opens in the **lower-right corner** by default, 16px from the edges. `ows-provider` writes the container's position inline with `!important`, so ordinary host CSS rules (`bottom`, `right`, …) on the container have no effect. Instead, the position reads these CSS custom properties, which you set on the `create()` container or any ancestor (`:root` works):

| Custom property | Default |
|-----------------|---------|
| `--ows-flyout-top` | `auto` |
| `--ows-flyout-right` | `16px` |
| `--ows-flyout-bottom` | `16px` |
| `--ows-flyout-left` | `auto` |
| `--ows-flyout-transform` | `none` |

To center the wallet in the window:

```css
.wallet-slot {
  --ows-flyout-top: 50%;
  --ows-flyout-left: 50%;
  --ows-flyout-right: auto;
  --ows-flyout-bottom: auto;
  --ows-flyout-transform: translate(-50%, -50%);
}
```

Unset `right` / `bottom` (`auto`) whenever you set `top` / `left`, or the box stretches between both edges. Size stays `walletSizeX` × `walletSizeY`; a centered 600px-tall flyout in a window shorter than 600px is cut off at the top and bottom, so pick `walletSizeY` to suit. On narrow viewports the full-screen drawer is used and these properties are ignored.

RPC requests have **no provider-imposed timeout**: user-paced methods (`personal_sign`, `eth_sendTransaction`, `wallet_requestExecutionPermissions`, …) stay pending until the Branding Layer responds or `proxy.destroy()` rejects them. Hosts that need a bound on a specific non-interactive call should apply their own `Promise.race` / abort at the call site.

### `proxy.ethereum`

`EIP1193Provider` — EIP-1193 `request` with typed results for known methods (`eth_requestAccounts` → `EVMAccountAddress[]`, `personal_sign` → signature hex, etc.). Construct with `new EIP1193Provider(invoke)` or use `OWSProxy.create`, which wires RPC automatically.

### `proxy.bitcoin`

`BitcoinHostClient` — Reown / BIP-122 static-wallet pattern helper (`proxy.bitcoin.getAccountAddresses(params?)`).

### `proxy.solana`

`SolanaHostClient` — Solana Host↔Branding wire (`getAccountAddress`, `signMessage`, `signTransaction`, `signAndSendTransaction`, `signIn`). Branding must `wallet.solana.register(provider)` for these methods to resolve.

Opt-in Wallet Standard discovery (never auto-registered in `OWSProxy.create`):

```ts
import { getWallets } from "@wallet-standard/app";

proxy.solana.registerSolanaWallet(); // optional { name?, icon? }
console.log(getWallets().get()); // includes "1Shot Wallet"

// later / on destroy:
proxy.solana.unregisterSolanaWallet();
```

Advertised features: `standard:connect` / `disconnect` / `events`, `solana:signMessage`, `solana:signIn`, `solana:signTransaction`, `solana:signAndSendTransaction` on chains `solana:mainnet` and `solana:devnet`. Connect uses `getAccountAddress`. Signing features call the wire; unimplemented Branding handlers surface as RPC errors (features stay discoverable). Full serialized transactions are split/merged with `@solana/transactions` inside the Host Standard adapter — Branding still receives message bytes.

### `proxy.rpc(method, params?)`

Extension RPC for wallet-specific methods (non–EIP-1193).

## EVM-only entry (`@1shotapi/ows-provider/evm`)

EVM-only hosts and wallet connectors can import `OWSProxyCore` from the `/evm` subpath. It has the same `create`, `ethereum`, `analytics`, `rpc`, `showWallet`, `hideWallet` and `destroy` surface as `OWSProxy`, without `solana`, `bitcoin` or `credentials` — so Solana Wallet Standard, `@solana/*` and OID4 code never reach the bundle (~7 KB gzip vs ~119 KB for the root entry).

```ts
import { OWSProxyCore, EWalletPresentationMode } from "@1shotapi/ows-provider/evm";

const proxy = await OWSProxyCore.create(container, "https://wallet.1shotapi.com/", {
  presentationMode: EWalletPresentationMode.Flyout,
});
const accounts = await proxy.ethereum.request({ method: "eth_requestAccounts" });
```

`OWSProxy` extends `OWSProxyCore`, so code written against the core type accepts either. wagmi apps should use [`@1shotapi/wagmi-connector`](../ows-wagmi/README.md) (`oneShotWallet()`), which loads this entry lazily.

## Architecture

```
Host Layer — OWSProxy
  └── Postmate iframe
        └── Branding Layer — OWSWallet
              └── Signing Layer — OWSSigner via ows-signer-utils
```

`OWSProxy` sets iframe Permissions Policy (`allow`) before navigation (WebAuthn + clipboard), including when using stock `postmate`. Pass `allowLocalAccess: true` when the branding layer must fetch LAN/loopback hosts (Chrome still prompts).

## License

MIT
