import { applySafeArea } from '@present-day/device/core'

applySafeArea()
const output = document.querySelector('output')
if (output) output.textContent = `${window.innerWidth} x ${window.innerHeight}`
