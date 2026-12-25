/**
 * Safari empties a WebGL canvas when it photographs the page for a page change,
 * so the drawing would blink before the turn. There the buffer is kept; other
 * browsers do not need it and draw faster without it.
 */
export const keepsPicture = () => "GestureEvent" in window;
