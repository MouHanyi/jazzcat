const turn = Math.PI * 2

// The neon bender and drum printer share this 200-unit drawing, Y down.
// Each entry starts a fresh path. Keep the record grooves clear of the ears.
export const emblem = [
  ['rim', p => p.arc(0, 0, 100, 0, turn)],
  ['cat', p => {
    p.moveTo(-2,-32)
    p.quadraticCurveTo(-12,-54,-38,-84)
    p.quadraticCurveTo(-40,-86,-41,-83)
    p.lineTo(-51,-59)
    p.quadraticCurveTo(-65,-56,-74,-45)
    p.lineTo(-98,-46)
    p.quadraticCurveTo(-101,-46,-99,-42)
    p.lineTo(-83,-13)
    p.bezierCurveTo(-78,17,-49,40,-15,22)
    p.bezierCurveTo(6,11,20,-4,42,1)
    p.bezierCurveTo(78,9,74,54,49,76)
  }],
  ['eye', p => {p.moveTo(-57,2);p.bezierCurveTo(-53,6,-44,4,-43,-3)}],
  ['eye', p => {p.moveTo(-27,-12);p.bezierCurveTo(-22,-8,-14,-11,-13,-18)}],
  ['groove', p => p.arc(0,0,92,-1.83,2.06)],
  ['groove', p => p.arc(0,0,85,-1.77,.47)]
]
