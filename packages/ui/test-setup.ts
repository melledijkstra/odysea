if (typeof Element !== 'undefined' && !Element.prototype.animate) {
  Element.prototype.animate = function animate() {
    const animation = {
      onfinish: null as (() => void) | null,
      oncancel: null as (() => void) | null,
      cancel() {
        this.oncancel?.()
      },
      finish() {
        this.onfinish?.()
      },
    }
    return animation as unknown as Animation
  }
}
