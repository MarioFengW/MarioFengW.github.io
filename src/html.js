import React from 'react';

/**
 * Gatsby's default HTML shell with one change: the viewport meta. A viewport
 * set in a page Head would be a second tag next to the default one, so it lives
 * here. viewport-fit=cover lets the layout reach under notches (the CSS pads
 * with env(safe-area-inset-*)); interactive-widget=resizes-content shrinks the
 * layout, not just the visual viewport, when the on-screen keyboard opens.
 */
export default function HTML({ htmlAttributes, headComponents, bodyAttributes, preBodyComponents, body, postBodyComponents }) {
  return (
    <html {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="x-ua-compatible" content="ie=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"
        />
        {headComponents}
      </head>
      <body {...bodyAttributes}>
        {preBodyComponents}
        <div key="body" id="___gatsby" dangerouslySetInnerHTML={{ __html: body }} />
        {postBodyComponents}
      </body>
    </html>
  );
}
