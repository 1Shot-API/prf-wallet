# @1shotapi/ows-provider

## 0.10.0

### Minor Changes

- 371ad0a: Flyout position can now be changed from host CSS. The flyout reads `--ows-flyout-top`, `--ows-flyout-right`, `--ows-flyout-bottom`, `--ows-flyout-left` and `--ows-flyout-transform` from the `create()` container (or any ancestor), and falls back to the lower-right corner (16px margins) when they are unset. Set them to center the wallet or move it to another corner. Previously the position was fixed inline with `!important`, so host stylesheets could not move it. The narrow-viewport drawer ignores these properties.

## 0.9.0

### Minor Changes

- ba29850: Add an EVM-only entry point, `@1shotapi/ows-provider/evm`, exporting `OWSProxyCore` (Branding iframe, `ethereum` EIP-1193 provider, `rpc`, display, analytics). `OWSProxy` now extends `OWSProxyCore` and adds the `credentials`, `bitcoin`, and `solana` namespaces; its public API is unchanged. Both packages declare `"sideEffects": false`, and the zod schemas on the Host RPC path in `ows-types` are marked pure, so the `/evm` entry bundles to about 7 KB gzipped instead of about 100 KB.

### Patch Changes

- Updated dependencies [ba29850]
- Updated dependencies [ba29850]
  - @1shotapi/ows-types@0.18.0

## 0.8.0

### Minor Changes

- 17fe471: **ows-provider:** Add Wallet Standard discovery on `proxy.solana.registerSolanaWallet()` / `unregisterSolanaWallet()`, forwarding connect and Solana features to the existing Branding wire. Host-side `@solana/transactions` helpers split/merge full serialized transactions for `signTransaction` / `signAndSendTransaction`.

  **ows-types:** Solana Phase 2 primitives and utils for Branding/Host:

  - Add `SolanaATAAddress` + `SolanaAddressUtils.asAtaAddress`
  - Rename `SolanaTransactionSignature` → `SolanaTransactionHash` (breaking rename; use the new export)
  - Add `TransactionHash` union (`EVMTransactionHash | SolanaTransactionHash`) and `parseTransactionHash`
  - Add `ConversionUtils.bytesToBase64` / `base64ToBytes` (standard base64 as `Base64String`) for Host↔Branding wire payloads

### Patch Changes

- Updated dependencies [17fe471]
  - @1shotapi/ows-types@0.15.0

## 0.7.0

### Minor Changes

- 972fd3b: Solana Phase 1: CAIP-2 `SolanaChainId` (`solana:mainnet` / `devnet` / `testnet`), branded program/mint/signature primitives, `SolanaSigner.signMessage` / `signTransaction` + Kit partial signer, and Host/Branding `solana.*` wire methods (`proxy.solana` / `wallet.solana.register`).

### Patch Changes

- Updated dependencies [972fd3b]
  - @1shotapi/ows-types@0.14.0

## 0.6.0

### Minor Changes

- 88a9f66: Remove RPC timeouts across Host and Signing layers. `RpcHostClient` (ows-provider) and `SignerRpcClient` (ows-signer-utils) no longer impose a 120s deadline — user-paced requests (`personal_sign`, `wallet_requestExecutionPermissions`, signer Confirm / WebAuthn, …) stay pending until the other layer responds, or reject on destroy / session clear. Removed: `OWSProxyOptions.rpcTimeoutMs`, `OWSSignerOptions.rpcTimeoutMs`, `RequestOptions.timeoutMs`, `DEFAULT_RPC_TIMEOUT_MS`, `OwsRpcTimeoutError`, and `OwsTimeoutError`. Hosts that need a bound on a non-interactive call should race their own deadline at the call site.

### Patch Changes

- Updated dependencies [88a9f66]
  - @1shotapi/ows-types@0.13.0

## 0.5.1

### Patch Changes

- 042beab: Bitcoin chain ids are now descriptive string sentinels (`"Bitcoin"`, `"BitcoinTestnet"`) instead of numeric `-1`/`-2`. Add `ChainUtils` for narrowing `OWSChainId` across EVM, Bitcoin, and Solana, plus `SolanaChainId` sentinels.
- Updated dependencies [042beab]
  - @1shotapi/ows-types@0.8.0

## 0.5.0

### Minor Changes

- 728eb8d: Add Bitcoin Native SegWit (P2WPKH) support:
  - `ows-types`: Replace `BitcoinAccountAddress` with `BitcoinSegwitAccountAddress`. Add `BitcoinSignatureHex`, `BitcoinTransactionHash`, `BitcoinChainId` (-1 mainnet, -2 testnet), `OWSChainId`, BIP-122 static wallet types, and dual-network Bitcoin cache methods on `IOWSSigner`.
  - `ows-signer-utils`: Add `BitcoinSigner` (`signer.bitcoin`), SegWit address derivation (`addressFromSecp256k1PublicKey`), BIP-143 transaction marshalling, and dual-network caching.
  - `ows-provider`: Add `BitcoinHostClient` (`proxy.bitcoin.getAccountAddresses`) conforming to Reown BIP-122 static-wallet pattern.
  - `ows-wallet-utils`: Add `validateBitcoinSegwitAddress` with strict bech32 SegWit v0 validation, and `BitcoinWalletRegistrar` (`wallet.bitcoin.register`).

### Patch Changes

- Updated dependencies [728eb8d]
  - @1shotapi/ows-types@0.7.0

## 0.4.2

### Patch Changes

- 36fa253: Wire Branding→Host EIP-1193 notifications (`chainChanged`, `accountsChanged`) over Postmate so hosts stay in sync when the wallet changes chain or accounts.
- Updated dependencies [36fa253]
  - @1shotapi/ows-types@0.5.1

## 0.4.1

### Patch Changes

- f0eff1f: Release focus from the wallet iframe before collapsing it, and mark the host shell `inert` (then `aria-hidden`) so Chrome no longer warns when hiding after a WebAuthn ceremony.

## 0.4.0

### Minor Changes

- 09afc87: Add Branding→Host analytics wire (`ows:analytics`): `IOWSAnalyticsEvent` / abstract `OWSAnalyticsEvent` (branding subclasses) with index-signature extras, `OWSWallet.analytics.emit`, and `OWSProxy.analytics` EventEmitter.

### Patch Changes

- Updated dependencies [09afc87]
  - @1shotapi/ows-types@0.4.0

## 0.3.1

### Patch Changes

- 28dc576: Use width-only viewport checks for flyout vs drawer so short desktop windows keep the corner flyout.

## 0.3.0

### Minor Changes

- 2f6bb67: Host-owned wallet sizing: flyout vs full-screen drawer, no branding size requests.

  `requestDisplay` is a show session only (no width/height). On small viewports the host panel opens as a full-screen drawer with a bottom wipe; larger viewports keep the lower-right flyout at `walletSizeX`/`walletSizeY`.

### Patch Changes

- Updated dependencies [2f6bb67]
  - @1shotapi/ows-types@0.2.4

## 0.2.1

### Patch Changes

- 498d823: Replace SignHelper `requestSendTransactionApproval` with branding-owned `approveAndSignTransaction`; export `prepareEvmTransaction`. Allow `camera` on the branding iframe for optional QR address scan.
- Updated dependencies [498d823]
  - @1shotapi/ows-types@0.1.3

## 0.2.0

### Minor Changes

- 58ef5d1: Add create-time `presentationMode` (`flyout` | `inline`) for branding iframe chrome. Presentation is immutable — recreate the proxy to switch (no reparent/`setPresentation`; that breaks Postmate). Default visible size is 360×600.

## 0.1.0

### Minor Changes

- 0e1b1d1: Move SD-JWT VC presentation and crypto utilities from `ows-wallet-utils` into `ows-types` (`utils/credentials/`). Drop `ows-provider`'s dependency on `ows-wallet-utils`; host apps use `@1shotapi/ows-types` for presentation helpers and `@1shotapi/ows-provider` for verify/proxy only.

  **Breaking:** `buildSdJwtVcPresentation`, `extractHolderJwkFromSdJwtVc`, and crypto helpers are no longer exported from `@1shotapi/ows-wallet-utils` or re-exported from `@1shotapi/ows-provider`. Use `PresentationUtils` / `CredentialCryptoUtils` from `@1shotapi/ows-types`. `CredentialCryptoUtils.createOwsEd25519HolderSigner` lives on `@1shotapi/ows-types`.

- aaf43d4: Add `OWSWallet.requestDisplay()` / `requestHide()` so the branding iframe can ask the host to show or hide a lower-right wallet flyout (opaque panel, no modal backdrop) before WebAuthn or approval UI in cross-origin embeds. Host-side `OWSProxy` handles `ows:requestDisplay`, `ows:requestHide`, and `ows:releaseDisplay`.
- e83e5ce: Fold verifiable credentials into core OWS packages: types and OID4 interfaces in `ows-types`, branding wire and SD-JWT presentation in `ows-wallet-utils`, host proxy and SD-JWT verify in `ows-provider`. Demo mocks live under `examples/shared` (not published). Removes `@1shotapi/ows-credentials`.

### Patch Changes

- 3c8b506: Add OID4VCI holder proof-of-possession via `ProofUtils` (`buildOid4vciProofJwt` / `verifyOid4vciProofJwt`, branded `JWKThumbprint`) and require proof in issuance context. Enforce `kb+jwt` audience during SD-JWT VC presentation verify.
- 89e40a9: Phase 3 credentials hardening: `ICredentialRepository`, `IIssuerTrustRegistry.isTrustedIssuer`, `CredentialsHelper`, host `acceptedIssuers` on present, fail-closed status checks, and stubbed `OWSSigner.encryptAES256` / `decryptAES256` with branded `AES256CipherText`.
- 9a87faf: Move shared EIP-1193 method lists and typed request tables into `@1shotapi/ows-types`. Add `RpcHelper` in `ows-wallet-utils` to register JSON-RPC read methods and chain switching on `OWSWallet` (replaces the registry rpc-provider module for branding apps).
- eae834a: Add `EVMChainId` and allow branding modules to register additional EIP-1193 methods (e.g. JSON-RPC reads) on the wallet Postmate model.
- Updated dependencies [0e1b1d1]
- Updated dependencies [aaf43d4]
- Updated dependencies [e83e5ce]
- Updated dependencies [3c8b506]
- Updated dependencies [89e40a9]
- Updated dependencies [a78bba8]
- Updated dependencies [9a87faf]
- Updated dependencies [eae834a]
- Updated dependencies [55f9a22]
- Updated dependencies [aaf43d4]
- Updated dependencies [8eeecf2]
  - @1shotapi/ows-types@0.1.0
