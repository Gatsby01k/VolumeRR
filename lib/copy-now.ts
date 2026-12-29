/**
 * Puts words on the clipboard within the press itself. The usual way answers
 * a moment later. By then the press has opened another app, this page has lost
 * the focus, and a browser may refuse. So it only helps out.
 */
export async function copyNow(text: string) {
  let taken = false;
  const put = (event: ClipboardEvent) => {
    if (!event.clipboardData) return;
    event.clipboardData.setData("text/plain", text);
    event.preventDefault();
    taken = true;
  };
  document.addEventListener("copy", put);
  const allowed = document.execCommand("copy");
  document.removeEventListener("copy", put);
  if (allowed && taken) return true;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
