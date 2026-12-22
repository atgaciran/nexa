"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Lang, translateText } from "@/locales/trToEn";

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (trText: string, enOverride?: string) => string;
}

const STORAGE_KEY = "nexa_lang";
const ATTRS_TO_TRANSLATE = ["placeholder", "title", "aria-label"] as const;
const SKIP_TEXT_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA"]);
const SKIP_ATTR_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE"]);

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("tr");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "tr") {
        setLangState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "tr" ? "en" : "tr");
  }, [lang, setLang]);

  const t = useCallback(
    (trText: string, enOverride?: string) => {
      if (lang === "tr") return trText;
      if (enOverride !== undefined) return enOverride;
      return translateText(trText, "en");
    },
    [lang]
  );

  // Sync <html lang> and apply deterministic DOM translation when EN is active
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;

    const originalTextMap =
      (window as unknown as { __nexaOrigText?: WeakMap<Text, string> }).__nexaOrigText ||
      new WeakMap<Text, string>();
    const originalAttrMap =
      (window as unknown as { __nexaOrigAttr?: WeakMap<Element, Record<string, string>> })
        .__nexaOrigAttr || new WeakMap<Element, Record<string, string>>();

    (window as unknown as { __nexaOrigText?: WeakMap<Text, string> }).__nexaOrigText =
      originalTextMap;
    (
      window as unknown as { __nexaOrigAttr?: WeakMap<Element, Record<string, string>> }
    ).__nexaOrigAttr = originalAttrMap;

    const isSkipped = (node: Node | null, forAttr = false): boolean => {
      const skipSet = forAttr ? SKIP_ATTR_TAGS : SKIP_TEXT_TAGS;
      let cur: Node | null = node;
      while (cur && cur !== document.body) {
        if (cur.nodeType === Node.ELEMENT_NODE) {
          const el = cur as Element;
          if (skipSet.has(el.tagName) || el.getAttribute("data-no-translate") === "true") {
            return true;
          }
        }
        cur = cur.parentNode;
      }
      return false;
    };

    const processTextNode = (textNode: Text) => {
      if (isSkipped(textNode.parentNode)) return;
      const current = textNode.nodeValue ?? "";
      if (!current.trim()) return;

      if (lang === "en") {
        if (!originalTextMap.has(textNode)) {
          originalTextMap.set(textNode, current);
        }
        const source = originalTextMap.get(textNode) ?? current;
        // If React updated the text node with a new Turkish string, refresh source
        const prevTranslated = translateText(source, "en");
        const effectiveSource =
          current !== prevTranslated && current !== source ? current : source;
        if (effectiveSource !== source) {
          originalTextMap.set(textNode, effectiveSource);
        }
        const translated = translateText(effectiveSource, "en");
        if (translated !== current) {
          textNode.nodeValue = translated;
        }
      } else {
        const orig = originalTextMap.get(textNode);
        if (orig !== undefined && orig !== current) {
          textNode.nodeValue = orig;
        }
      }
    };

    const processElementAttrs = (el: Element) => {
      if (isSkipped(el, true)) return;
      for (const attr of ATTRS_TO_TRANSLATE) {
        const val = el.getAttribute(attr);
        if (!val) continue;
        let stored = originalAttrMap.get(el);
        if (lang === "en") {
          if (!stored) {
            stored = {};
            originalAttrMap.set(el, stored);
          }
          if (!(attr in stored)) {
            stored[attr] = val;
          }
          const source = stored[attr];
          const translated = translateText(source, "en");
          if (translated !== val) {
            el.setAttribute(attr, translated);
          }
        } else if (stored && attr in stored) {
          const orig = stored[attr];
          if (orig !== val) {
            el.setAttribute(attr, orig);
          }
        }
      }
    };

    const walkSubtree = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) {
        processTextNode(root as Text);
        return;
      }
      if (root.nodeType !== Node.ELEMENT_NODE) return;
      processElementAttrs(root as Element);

      const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
      );
      let node = walker.nextNode();
      while (node) {
        if (node.nodeType === Node.TEXT_NODE) {
          processTextNode(node as Text);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          processElementAttrs(node as Element);
        }
        node = walker.nextNode();
      }
    };

    walkSubtree(document.body);

    if (lang !== "en") return;

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData" && mutation.target.nodeType === Node.TEXT_NODE) {
          processTextNode(mutation.target as Text);
        } else if (mutation.type === "attributes" && mutation.target.nodeType === Node.ELEMENT_NODE) {
          processElementAttrs(mutation.target as Element);
        } else if (mutation.type === "childList") {
          mutation.addedNodes.forEach((added) => walkSubtree(added));
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRS_TO_TRANSLATE],
    });

    return () => observer.disconnect();
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
