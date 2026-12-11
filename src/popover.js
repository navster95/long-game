// Shared popover placement. fx is the anchor's horizontal position as a fraction (0..1) of its container.
// Mapping the anchor to the same fraction of the popover's own width keeps it inside the container at both edges.
export const popX = (fx) => ({ transform: `translateX(-${Math.min(1, Math.max(0, fx)) * 100}%)` })
export const popXY = (fx, fy) => ({ transform: `translate(-${Math.min(1, Math.max(0, fx)) * 100}%, ${fy < 0.3 ? '14px' : 'calc(-100% - 14px)'})` }) // flips below near the top edge
