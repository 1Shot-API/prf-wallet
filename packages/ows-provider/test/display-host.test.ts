import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  DisplayRequestId,
  OWS_DISPLAY_READY_MODEL_METHOD,
  OWS_HIDE_READY_MODEL_METHOD,
  OWS_RELEASE_DISPLAY_EVENT,
  OWS_REQUEST_DISPLAY_EVENT,
  OWS_REQUEST_HIDE_EVENT,
  serializeRpc,
} from "@1shotapi/ows-types";
import {
  applyHiddenWalletContainerStyles,
  applyHiddenWalletFrameStyles,
  DisplayHostHandler,
  EWalletPresentationMode,
  releaseWalletFrameFocus,
} from "../src/display/DisplayHostHandler.ts";

class MockHTMLIFrameElement {}

function createMockParent() {
  const listeners = new Map<string, (data: unknown) => void>();
  const calls: Array<{ method: string; data: unknown }> = [];
  const frame = {
    className: "",
    style: {
      length: 0,
      item: () => "",
      getPropertyValue: () => "",
      setProperty: function (this: Record<string, string>, name: string, value: string) {
        this[name] = value;
      },
      removeProperty: function (this: Record<string, string>, name: string) {
        delete this[name];
      },
    } as unknown as CSSStyleDeclaration,
    parentElement: {
      className: "",
      inert: false,
      style: {
        length: 0,
        item: () => "",
        getPropertyValue: () => "",
        setProperty: function (this: Record<string, string>, name: string, value: string) {
          this[name] = value;
        },
        removeProperty: function (this: Record<string, string>, name: string) {
          delete this[name];
        },
      } as unknown as CSSStyleDeclaration,
      getAttribute(name: string) {
        return name === "aria-hidden" ? "true" : null;
      },
      setAttribute() {},
      removeAttribute() {},
    },
    focus() {},
    blur() {},
    contentWindow: { focus() {}, blur() {} },
    removeAttribute() {},
  };

  const parent = {
    frame,
    on(event: string, cb: (data: unknown) => void) {
      listeners.set(event, cb);
    },
    call(method: string, data: unknown) {
      calls.push({ method, data });
    },
  };

  return {
    parent: parent as never,
    listeners,
    calls,
    frame,
  };
}

function ensureWindow(): {
  innerWidth: number;
  innerHeight: number;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
} {
  if (typeof (globalThis as { window?: unknown }).window === "undefined") {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      writable: true,
      value: {
        innerWidth: 1024,
        innerHeight: 768,
        addEventListener() {},
        removeEventListener() {},
      },
    });
  }
  return (globalThis as unknown as { window: ReturnType<typeof ensureWindow> })
    .window;
}

function stubViewport(width: number, height: number): () => void {
  const win = ensureWindow();
  const previous = {
    innerWidth: Object.getOwnPropertyDescriptor(win, "innerWidth"),
    innerHeight: Object.getOwnPropertyDescriptor(win, "innerHeight"),
  };
  Object.defineProperty(win, "innerWidth", {
    configurable: true,
    get: () => width,
  });
  Object.defineProperty(win, "innerHeight", {
    configurable: true,
    get: () => height,
  });
  return () => {
    if (previous.innerWidth) {
      Object.defineProperty(win, "innerWidth", previous.innerWidth);
    }
    if (previous.innerHeight) {
      Object.defineProperty(win, "innerHeight", previous.innerHeight);
    }
  };
}

describe("DisplayHostHandler", () => {
  before(() => {
    // @ts-expect-error test shim for instanceof checks in Node
    globalThis.HTMLIFrameElement = MockHTMLIFrameElement;
  });

  after(() => {
    // @ts-expect-error cleanup test shim
    delete globalThis.HTMLIFrameElement;
  });

  it("shows lower-right flyout when viewport fits wallet size + 32px", () => {
    const restore = stubViewport(800, 700);
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    new DisplayHostHandler(mock.parent);

    const displayId = DisplayRequestId("10");
    mock.listeners.get(OWS_REQUEST_DISPLAY_EVENT)?.(
      serializeRpc({ displayId }),
    );

    assert.equal(mock.calls.length, 1);
    assert.equal(mock.calls[0]?.method, OWS_DISPLAY_READY_MODEL_METHOD);
    assert.equal(
      JSON.parse(mock.calls[0]!.data as string).displayId,
      displayId,
    );

    const frameStyle = mock.frame.style as unknown as Record<string, string>;
    assert.equal(frameStyle.width, "100%");
    assert.equal(frameStyle.height, "100%");
    assert.equal(frameStyle.position, "static");
    const containerStyle = mock.frame.parentElement.style as unknown as Record<
      string,
      string
    >;
    assert.equal(containerStyle.position, "fixed");
    assert.equal(containerStyle.bottom, "var(--ows-flyout-bottom, 16px)");
    assert.equal(containerStyle.right, "var(--ows-flyout-right, 16px)");
    assert.equal(containerStyle.opacity, "1");
    assert.equal(containerStyle.width, "360px");
    assert.equal(containerStyle.height, "600px");
    restore();
  });

  it("uses walletSizeX / walletSizeY when provided", () => {
    const restore = stubViewport(800, 700);
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    new DisplayHostHandler(mock.parent, {
      walletSizeX: 320,
      walletSizeY: 480,
    });

    mock.listeners.get(OWS_REQUEST_DISPLAY_EVENT)?.(
      serializeRpc({
        displayId: DisplayRequestId("11"),
      }),
    );

    const containerStyle = mock.frame.parentElement.style as unknown as Record<
      string,
      string
    >;
    assert.equal(containerStyle.width, "320px");
    assert.equal(containerStyle.height, "480px");
    restore();
  });

  it("uses full-screen drawer when viewport is narrower than wallet width + 32px", () => {
    const restore = stubViewport(360, 900);
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    new DisplayHostHandler(mock.parent, {
      walletSizeX: 360,
      walletSizeY: 600,
    });

    mock.listeners.get(OWS_REQUEST_DISPLAY_EVENT)?.(
      serializeRpc({ displayId: DisplayRequestId("12") }),
    );

    const containerStyle = mock.frame.parentElement.style as unknown as Record<
      string,
      string
    >;
    assert.equal(containerStyle.position, "fixed");
    assert.equal(containerStyle.inset, "0");
    assert.equal(containerStyle.width, "100%");
    assert.equal(containerStyle.height, "100%");
    assert.equal(containerStyle.bottom, "0");
    assert.equal(containerStyle.right, "0");
    restore();
  });

  it("reads flyout position from --ows-flyout-* with lower-right defaults", () => {
    const restore = stubViewport(1280, 800);
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    new DisplayHostHandler(mock.parent);

    mock.listeners.get(OWS_REQUEST_DISPLAY_EVENT)?.(
      serializeRpc({ displayId: DisplayRequestId("14") }),
    );

    const containerStyle = mock.frame.parentElement.style as unknown as Record<
      string,
      string
    >;
    assert.equal(containerStyle.top, "var(--ows-flyout-top, auto)");
    assert.equal(containerStyle.right, "var(--ows-flyout-right, 16px)");
    assert.equal(containerStyle.bottom, "var(--ows-flyout-bottom, 16px)");
    assert.equal(containerStyle.left, "var(--ows-flyout-left, auto)");
    assert.equal(
      containerStyle.transform,
      "var(--ows-flyout-transform, none)",
    );
    restore();
  });

  it("drawer ignores --ows-flyout-* position", () => {
    const restore = stubViewport(360, 900);
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    new DisplayHostHandler(mock.parent);

    mock.listeners.get(OWS_REQUEST_DISPLAY_EVENT)?.(
      serializeRpc({ displayId: DisplayRequestId("15") }),
    );

    const containerStyle = mock.frame.parentElement.style as unknown as Record<
      string,
      string
    >;
    for (const value of Object.values(containerStyle)) {
      if (typeof value === "string") {
        assert.doesNotMatch(value, /--ows-flyout-/);
      }
    }
    restore();
  });

  it("keeps flyout on a short-but-wide desktop viewport", () => {
    // 1080p @ 150% DPI with browser chrome often yields height < 632.
    const restore = stubViewport(1280, 600);
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    new DisplayHostHandler(mock.parent, {
      walletSizeX: 360,
      walletSizeY: 600,
    });

    mock.listeners.get(OWS_REQUEST_DISPLAY_EVENT)?.(
      serializeRpc({ displayId: DisplayRequestId("13") }),
    );

    const containerStyle = mock.frame.parentElement.style as unknown as Record<
      string,
      string
    >;
    assert.equal(containerStyle.width, "360px");
    assert.equal(containerStyle.height, "600px");
    assert.equal(containerStyle.bottom, "var(--ows-flyout-bottom, 16px)");
    assert.equal(containerStyle.right, "var(--ows-flyout-right, 16px)");
    restore();
  });

  it("shouldUseDrawer is true only when width cannot fit margin", () => {
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    const handler = new DisplayHostHandler(mock.parent, {
      walletSizeX: 360,
      walletSizeY: 600,
    });

    // Needs width ≥ 392 (size + 16px each side)
    const restoreNarrow = stubViewport(391, 900);
    assert.equal(handler.shouldUseDrawer(), true);
    restoreNarrow();

    const restoreShortWide = stubViewport(1280, 500);
    assert.equal(handler.shouldUseDrawer(), false);
    restoreShortWide();

    const restoreFit = stubViewport(392, 500);
    assert.equal(handler.shouldUseDrawer(), false);
    restoreFit();

    handler.destroy();
  });

  it("hides on requestHide and notifies child", async () => {
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    new DisplayHostHandler(mock.parent);

    mock.listeners.get(OWS_REQUEST_HIDE_EVENT)?.(serializeRpc({}));

    await Promise.resolve();
    assert.equal(mock.calls.length, 1);
    assert.equal(mock.calls[0]?.method, OWS_HIDE_READY_MODEL_METHOD);
  });

  it("applyHiddenWalletContainerStyles collapses container before iframe exists", () => {
    const attrs = new Map<string, string>();
    const container = {
      className: "wallet-container",
      inert: false,
      style: {
        length: 0,
        item: () => "",
        getPropertyValue: () => "",
        setProperty: function (this: Record<string, string>, name: string, value: string) {
          this[name] = value;
        },
        removeProperty: function (this: Record<string, string>, name: string) {
          delete this[name];
        },
      } as unknown as CSSStyleDeclaration,
      setAttribute(name: string, value: string) {
        attrs.set(name, value);
      },
      removeAttribute(name: string) {
        attrs.delete(name);
      },
      getAttribute(name: string) {
        return attrs.get(name) ?? null;
      },
    };

    applyHiddenWalletContainerStyles(container as never);

    const style = container.style as unknown as Record<string, string>;
    assert.equal(style.width, "0");
    assert.equal(style.height, "0");
    assert.equal(style.opacity, "0");
    assert.equal(style["clip-path"], "inset(50%)");
    assert.equal(style["pointer-events"], "none");
    assert.equal(container.inert, true);
    assert.equal(attrs.get("aria-hidden"), "true");
  });

  it("releaseWalletFrameFocus moves activeElement off the iframe", () => {
    const previousDocument = (globalThis as { document?: Document }).document;
    const body = {
      appendChild(node: Node) {
        return node;
      },
    };
    let active: { focus?: () => void; blur?: () => void } | null = null;
    const frame = {
      blur() {
        // Simulated iframe blur that does not clear activeElement (Chrome + WebAuthn).
      },
      contains() {
        return false;
      },
    };
    active = frame;

    Object.defineProperty(globalThis, "document", {
      configurable: true,
      writable: true,
      value: {
        body,
        get activeElement() {
          return active;
        },
        createElement(tag: string) {
          assert.equal(tag, "span");
          const sink = {
            tabIndex: 0,
            style: { cssText: "" },
            setAttribute() {},
            focus() {
              active = sink;
            },
            remove() {
              active = body;
            },
          };
          return sink;
        },
      },
    });

    try {
      releaseWalletFrameFocus(frame as never);
      assert.notEqual(active, frame);
    } finally {
      if (previousDocument === undefined) {
        delete (globalThis as { document?: Document }).document;
      } else {
        Object.defineProperty(globalThis, "document", {
          configurable: true,
          writable: true,
          value: previousDocument,
        });
      }
    }
  });

  it("applyHiddenWalletFrameStyles hides iframe at append time", () => {
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);

    applyHiddenWalletFrameStyles(mock.frame as never);

    const frameStyle = mock.frame.style as unknown as Record<string, string>;
    assert.equal(frameStyle.opacity, "0");
    assert.equal(frameStyle["pointer-events"], "none");
    assert.equal(frameStyle.width, "100%");
  });

  it("initializeHidden collapses a full-screen host container", () => {
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    const containerStyle = mock.frame.parentElement.style as unknown as Record<
      string,
      string
    >;
    containerStyle.inset = "0";
    containerStyle.width = "100%";
    containerStyle.height = "100%";

    const handler = new DisplayHostHandler(mock.parent);
    handler.initializeHidden();

    assert.equal(containerStyle.width, "0");
    assert.equal(containerStyle.height, "0");
    assert.equal(containerStyle["clip-path"], "inset(50%)");
    assert.equal(containerStyle.opacity, "0");
    assert.equal(containerStyle["pointer-events"], "none");
    handler.destroy();
  });

  it("prepareForRpcAccess shows 1×1 passthrough when panel is hidden", () => {
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    const handler = new DisplayHostHandler(mock.parent);

    handler.prepareForRpcAccess();

    const containerStyle = mock.frame.parentElement.style as unknown as Record<
      string,
      string
    >;
    assert.equal(containerStyle["clip-path"], "none");
    assert.equal(containerStyle.overflow, "hidden");
    assert.equal(containerStyle.width, "1px");
    assert.equal(containerStyle.height, "1px");
    handler.destroy();
  });

  it("prepareForRpcAccess keeps a visible host panel instead of collapsing to 1×1", () => {
    const restore = stubViewport(800, 700);
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    const handler = new DisplayHostHandler(mock.parent, {
      walletSizeX: 360,
      walletSizeY: 600,
    });

    handler.show();
    handler.prepareForRpcAccess();

    const containerStyle = mock.frame.parentElement.style as unknown as Record<
      string,
      string
    >;
    assert.equal(containerStyle.width, "360px");
    assert.equal(containerStyle.height, "600px");
    assert.equal(containerStyle.opacity, "1");
    handler.destroy();
    restore();
  });

  it("inline mode fills create container and ignores host hide", async () => {
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    const handler = new DisplayHostHandler(mock.parent, {
      presentationMode: EWalletPresentationMode.Inline,
    });
    handler.initializeInlineVisible();

    const containerStyle = mock.frame.parentElement.style as unknown as Record<
      string,
      string
    >;
    assert.equal(containerStyle.position, "absolute");
    assert.equal(containerStyle.width, "100%");
    assert.equal(containerStyle.height, "100%");

    handler.hide();
    assert.equal(containerStyle.width, "100%");
    assert.equal(containerStyle.opacity, "1");

    mock.listeners.get(OWS_REQUEST_HIDE_EVENT)?.(serializeRpc({}));
    await Promise.resolve();
    assert.equal(mock.calls[0]?.method, OWS_HIDE_READY_MODEL_METHOD);
    assert.equal(containerStyle.width, "100%");
    assert.equal(containerStyle.opacity, "1");
    handler.destroy();
  });

  it("allows a new display session after release", () => {
    const restore = stubViewport(800, 700);
    const mock = createMockParent();
    Object.setPrototypeOf(mock.frame, MockHTMLIFrameElement.prototype);
    const handler = new DisplayHostHandler(mock.parent);
    const displayId = DisplayRequestId("2");

    mock.listeners.get(OWS_REQUEST_DISPLAY_EVENT)?.(
      serializeRpc({ displayId }),
    );

    mock.listeners.get(OWS_RELEASE_DISPLAY_EVENT)?.(
      serializeRpc({ displayId }),
    );

    mock.calls.length = 0;
    mock.listeners.get(OWS_REQUEST_DISPLAY_EVENT)?.(
      serializeRpc({ displayId: DisplayRequestId("3") }),
    );

    assert.equal(mock.calls.length, 1);
    handler.destroy();
    restore();
  });
});
