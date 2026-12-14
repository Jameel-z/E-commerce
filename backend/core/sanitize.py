"""HTML sanitising for admin-entered rich text (product descriptions)."""
import re
from html import unescape
from typing import Optional

import nh3

# What the admin rich-text editor can produce; everything else is dropped.
_ALLOWED_TAGS = {
    "p", "br", "hr", "span", "div",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "strong", "b", "em", "i", "u", "s", "sub", "sup", "mark",
    "code", "pre", "blockquote",
    "ul", "ol", "li",
    "a", "img",
    "table", "thead", "tbody", "tfoot", "tr", "th", "td", "colgroup", "col",
}

_ALLOWED_ATTRIBUTES = {
    "*": {"style"},
    "a": {"href", "target", "class"},
    "img": {"src", "alt", "title", "width", "height"},
    "th": {"colspan", "rowspan", "colwidth"},
    "td": {"colspan", "rowspan", "colwidth"},
    "ol": {"start"},
}

_ALLOWED_STYLE_PROPERTIES = {"color", "text-align", "width", "min-width"}

_CLEANER = nh3.Cleaner(
    tags=_ALLOWED_TAGS,
    clean_content_tags={"script", "style", "iframe", "object", "embed", "noscript", "template"},
    attributes=_ALLOWED_ATTRIBUTES,
    filter_style_properties=_ALLOWED_STYLE_PROPERTIES,
    url_schemes={"http", "https", "mailto", "tel"},
    link_rel="noopener noreferrer nofollow",
    strip_comments=True,
)

_TAG_RE = re.compile(r"<[^>]*>")
_SPACE_RE = re.compile(r"\s+")


def sanitize_rich_text(value: Optional[str]) -> Optional[str]:
    """Return ``value`` with scripts, event handlers and unsafe URLs removed."""
    if value is None or value == "":
        return value
    return _CLEANER.clean(value)


def html_to_text(value: Optional[str]) -> str:
    """Plain text of an HTML fragment, for feeds that do not accept markup."""
    if not value:
        return ""
    without_tags = _TAG_RE.sub(" ", _CLEANER.clean(value))
    return _SPACE_RE.sub(" ", unescape(without_tags)).strip()
