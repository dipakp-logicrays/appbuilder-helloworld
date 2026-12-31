/* global window, Element, HTMLElement */
if (typeof window !== 'undefined') {
  require('@testing-library/jest-dom')

  if (!window.matchMedia) {
    window.matchMedia = (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false
    })
  }

  if (typeof global.ResizeObserver === 'undefined') {
    global.ResizeObserver = class ResizeObserver {
      constructor (callback) {
        this.callback = callback
      }
      observe (target) {
        if (this.callback) {
          this.callback([{
            target,
            contentRect: { width: 1024, height: 600, top: 0, left: 0, bottom: 600, right: 1024 }
          }], this)
        }
      }
      unobserve () {}
      disconnect () {}
    }
  }

  if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }

  if (typeof HTMLElement !== 'undefined') {
    if (!HTMLElement.prototype.hasPointerCapture) {
      HTMLElement.prototype.hasPointerCapture = () => false
    }
    if (!HTMLElement.prototype.setPointerCapture) {
      HTMLElement.prototype.setPointerCapture = () => {}
    }
    if (!HTMLElement.prototype.releasePointerCapture) {
      HTMLElement.prototype.releasePointerCapture = () => {}
    }
  }
}
