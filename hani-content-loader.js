(function (global) {
  "use strict";

  const HANI_CONTENT_BASE = "./content/";

  function sanitizeContentPath(rawPath) {
    if (typeof rawPath !== "string") {
      throw new Error("Content path must be a string");
    }
    const trimmed = rawPath.trim();
    if (!trimmed) {
      throw new Error("Content path is empty");
    }
    if (/^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|\/\/)/.test(trimmed)) {
      throw new Error("Absolute URL is not allowed");
    }
    if (trimmed.startsWith("/")) {
      throw new Error("Leading slash is not allowed");
    }
    let clean = trimmed;
    while (clean.startsWith("./")) {
      clean = clean.slice(2);
    }
    if (!clean || clean.startsWith("/") || clean.endsWith("/")) {
      throw new Error("Invalid content path");
    }
    if (clean.includes("..")) {
      throw new Error("Parent traversal is not allowed");
    }
    if (!/^[A-Za-z0-9/._-]+$/.test(clean)) {
      throw new Error("Content path contains disallowed characters");
    }
    if (clean.includes("//") || clean.split("/").some(seg => !seg || seg === "." || seg === "..")) {
      throw new Error("Invalid content path segment");
    }
    return clean;
  }

  async function requestJson(url, validate, timeoutMs) {
    if (typeof global.fetch !== "function") {
      throw new Error("Global fetch is not available");
    }
    const init = { cache: "no-store", credentials: "omit" };
    let timer = null;
    if (typeof timeoutMs === "number" && timeoutMs > 0 && typeof global.AbortController === "function" && typeof global.setTimeout === "function") {
      const controller = new global.AbortController();
      init.signal = controller.signal;
      timer = global.setTimeout(() => controller.abort(), timeoutMs);
    }
    try {
      return await readJson(await global.fetch(url, init), validate);
    } finally {
      if (timer !== null && typeof global.clearTimeout === "function") global.clearTimeout(timer);
    }
  }

  async function readJson(res, validate) {
    if (!res || res.ok === false || (typeof res.status === "number" && res.status !== 200)) {
      const status = res && typeof res.status === "number" ? res.status : "unknown";
      throw new Error("Content HTTP " + status);
    }
    if (typeof res.json !== "function") {
      throw new Error("Response does not support json()");
    }
    const data = await res.json();
    if (typeof validate === "function") {
      const ok = await validate(data);
      if (!ok) {
        throw new Error("Content validation failed");
      }
    }
    return data;
  }

  async function fetchJson(path, options) {
    const opts = options && typeof options === "object" ? options : {};
    const cleanPath = sanitizeContentPath(path);
    const primaryUrl = HANI_CONTENT_BASE + cleanPath;
    const fallbackUrl = typeof opts.fallbackUrl === "string" ? opts.fallbackUrl.trim() : "";
    const validate = opts.validate;
    const timeoutMs = opts.timeoutMs;

    try {
      const data = await requestJson(primaryUrl, validate, timeoutMs);
      return { data, source: "content" };
    } catch (primaryError) {
      if (!fallbackUrl) {
        throw primaryError;
      }
      const data = await requestJson(fallbackUrl, validate, timeoutMs);
      return { data, source: "fallback" };
    }
  }

  function readItemId(item) {
    try {
      return item && typeof item === "object" && "id" in item ? item.id : null;
    } catch (_) {
      return null;
    }
  }

  function partitionValid(items, validateItem, label) {
    if (typeof validateItem !== "function") {
      throw new TypeError("validateItem must be a function");
    }
    const tag = typeof label === "string" && label.trim() ? label.trim() : "content";
    if (!Array.isArray(items)) {
      const quarantined = [{ index: -1, id: null, item: items, reason: "not-array" }];
      if (global.console && typeof global.console.warn === "function") {
        global.console.warn("[HaniContentLoader] quarantined 1 " + tag + " item(s): #-1:not-array");
      }
      return { valid: [], quarantined };
    }
    const valid = [];
    const quarantined = [];
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      const id = readItemId(item);
      try {
        if (validateItem(item, index)) {
          valid.push(item);
        } else {
          quarantined.push({ index, id, item, reason: "validation-false" });
        }
      } catch (err) {
        const reason = String(err && err.message ? err.message : err).replace(/[\r\n]+/g, " ");
        quarantined.push({ index, id, item, reason });
      }
    }
    if (quarantined.length > 0 && global.console && typeof global.console.warn === "function") {
      const summary = quarantined
        .slice(0, 5)
        .map(entry => "#" + entry.index + (entry.id != null ? "(" + String(entry.id).replace(/[\r\n]+/g, " ") + ")" : "") + ":" + entry.reason)
        .join(", ");
      const suffix = quarantined.length > 5 ? " (+" + (quarantined.length - 5) + " more)" : "";
      global.console.warn("[HaniContentLoader] quarantined " + quarantined.length + " " + tag + " item(s): " + summary + suffix);
    }
    return { valid, quarantined };
  }

  global.HaniContentLoader = Object.freeze({
    HANI_CONTENT_BASE,
    fetchJson,
    partitionValid
  });
})(globalThis);
