export const FILE_URL_REVOKE_DELAY_MS = 60000
export const FILE_OPEN_NAVIGATE = 'navigate'
export const FILE_OPEN_DOWNLOAD = 'download'

// the viewer tab is opened synchronously inside the click so the popup blocker allows it;
// when it was blocked (no window handle) the file is downloaded instead
export function planFileOpen(openState) {
  return openState?.viewerOpened === true ? FILE_OPEN_NAVIGATE : FILE_OPEN_DOWNLOAD
}
