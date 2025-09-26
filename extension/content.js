// Linkify phone numbers on the page so they become click-to-call tel: anchors.
const PHONE_REGEX = /(?:\+?\s*(?:\(\s*)?)?\d[\d\s().-]{5,}\d(?:\s*(?:ext\.?|extension|x)\s*\d{1,6})?/gi;
const IGNORED_PARENT_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'SELECT', 'BUTTON']);
const LINKIFIED_ATTR = 'data-phone-linkified';

function normalizeTelHref(rawPhone) {
  if (!rawPhone) {
    return null;
  }

  let working = rawPhone.trim();
  const extensionMatch = working.match(/\b(?:ext\.?|extension|x)\s*(\d{1,6})\b/i);
  let extensionDigits = '';

  if (extensionMatch) {
    extensionDigits = extensionMatch[1];
    working = (working.slice(0, extensionMatch.index) + working.slice(extensionMatch.index + extensionMatch[0].length)).trim();
  }

  working = working.replace(/^tel:/i, '').trim();
  working = working.replace(/^[^\d+]+/, '');

  if (!working) {
    return null;
  }

  const hasLeadingPlus = /^\+/.test(working) || /^\(\s*\+/.test(rawPhone.trim());
  const digitsOnly = working.replace(/[^\d]/g, '');

  if (digitsOnly.length < 7) {
    return null;
  }

  const normalizedNumber = (hasLeadingPlus ? '+' : '') + digitsOnly;
  return extensionDigits ? `tel:${normalizedNumber};ext=${extensionDigits}` : `tel:${normalizedNumber}`;
}

function shouldSkipTextNode(node) {
  if (!node || !node.parentElement) {
    return true;
  }

  const parent = node.parentElement;

  if (parent.closest(`[${LINKIFIED_ATTR}]`)) {
    return true;
  }

  if (parent.isContentEditable) {
    return true;
  }

  if (parent.tagName === 'A') {
    return false;
  }

  return IGNORED_PARENT_TAGS.has(parent.tagName);
}

function linkifyExistingAnchor(anchor, matches, rawText) {
  if (!matches.length) {
    return;
  }

  const match = matches[0];
  const matchText = match[0];
  const start = match.index || 0;
  const end = start + matchText.length;

  const leadingText = rawText.slice(0, start).trim();
  const trailingText = rawText.slice(end).trim();

  if (leadingText || trailingText) {
    return;
  }

  const telHref = normalizeTelHref(matchText);
  if (!telHref) {
    return;
  }

  if (anchor.getAttribute('href')?.startsWith('tel:')) {
    anchor.setAttribute(LINKIFIED_ATTR, 'true');
    return;
  }

  anchor.href = telHref;
  anchor.textContent = matchText.trim();
  anchor.setAttribute(LINKIFIED_ATTR, 'true');
}

function linkifyTextNode(textNode) {
  const text = textNode.nodeValue;
  if (!text) {
    return;
  }

  PHONE_REGEX.lastIndex = 0;
  if (!PHONE_REGEX.test(text)) {
    return;
  }

  PHONE_REGEX.lastIndex = 0;
  const matches = [...text.matchAll(PHONE_REGEX)];
  if (!matches.length) {
    return;
  }

  const parentElement = textNode.parentElement;
  if (parentElement && parentElement.tagName === 'A') {
    linkifyExistingAnchor(parentElement, matches, text);
    return;
  }

  const fragment = document.createDocumentFragment();
  let lastIndex = 0;

  for (const match of matches) {
    const matchText = match[0];
    const start = match.index || 0;
    const end = start + matchText.length;

    if (start > lastIndex) {
      fragment.append(text.slice(lastIndex, start));
    }

    const telHref = normalizeTelHref(matchText);
    if (telHref) {
      const anchor = document.createElement('a');
      anchor.href = telHref;
      anchor.textContent = matchText.trim();
      anchor.setAttribute(LINKIFIED_ATTR, 'true');
      fragment.append(anchor);
    } else {
      fragment.append(matchText);
    }

    lastIndex = end;
  }

  if (lastIndex < text.length) {
    fragment.append(text.slice(lastIndex));
  }

  textNode.replaceWith(fragment);
}

function walkAndLinkify(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return shouldSkipTextNode(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    }
  });

  let currentNode = walker.nextNode();
  while (currentNode) {
    linkifyTextNode(currentNode);
    currentNode = walker.nextNode();
  }
}

function processPotentialNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (!shouldSkipTextNode(node)) {
      linkifyTextNode(node);
    }
    return;
  }

  if (node.nodeType === Node.ELEMENT_NODE) {
    if (!node.closest(`[${LINKIFIED_ATTR}]`)) {
      walkAndLinkify(node);
    }
  }
}

function observeMutations() {
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
        // Text content within existing nodes changed
        const target = mutation.target;
        if (target && target.nodeType === Node.TEXT_NODE) {
          processPotentialNode(target);
        }
        continue;
      }

      if (mutation.type === 'childList') {
        for (const node of mutation.addedNodes) {
          processPotentialNode(node);
        }
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
}

function init() {
  if (!document.body) {
    const observer = new MutationObserver(() => {
      if (document.body) {
        observer.disconnect();
        walkAndLinkify(document.body);
        observeMutations();
      }
    });

    observer.observe(document.documentElement || document, {
      childList: true,
      subtree: true
    });

    return;
  }

  walkAndLinkify(document.body);
  observeMutations();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
