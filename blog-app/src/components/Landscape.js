// Layered ink landscape drawn in a fixed viewBox to preserve the horizon.
function Pines({x, y, count, size, color}) {
  return <g fill={color}>{Array.from({length:count}, (_, i) => {
    const height = size * (0.45 + 0.55 * Math.abs(Math.sin(13*i+1)));
    return <path key={i} transform={'translate(' + (x+i*size*.24) + ' ' + (y+Math.sin(i*.4)*7) + ') scale(' + height/100 + ')'}
      d="M0 -100 L-13 -58 -6 -62 -19 -32 -11 -36 -25 0 25 0 11 -36 19 -32 6 -62 13 -58Z"/>;
  })}</g>;
}

export default function Landscape() {
  return <svg className="landscape" viewBox="0 0 660 360" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <circle fill="#f99059" cx="422" cy="137" r="91"/>
    <path fill="#ffedce" d="M236 101h182l-55 -5q-26 -23 -49 -3zM490 72h152l-51 -6q-22 -17 -45 -1z"/>
    <path fill="#e6b188" d="M0 304L186 171 214 181 274 146 310 167 364 124 425 185 483 150 660 210V360H0Z"/>
    <path fill="#91b4a3" d="M0 329L155 225 250 196 328 218 470 161 510 171 591 111 660 144V360H0Z"/>
    <path fill="#498881" d="M0 337Q160 182 320 233T660 141V360H0Z"/>
    <path fill="#ffcf90" d="M0 255H660V360H0Z"/>
    <path fill="#ffedc0" d="M327 261h161l-84 5zm20 15h172l-104 5zm-71 18h200l-124 6zm33 20h204l-91 9z"/>
    <Pines x={470} y={266} count={22} size={48} color="#24665d"/>
    <path fill="#24665d" d="M660 229L465 259 370 271 540 285 660 302Z"/>
    <Pines x={63} y={304} count={20} size={55} color="#174e49"/>
    <path fill="#174e49" d="M0 292Q175 253 371 307L157 325 0 343Z"/>
    <Pines x={519} y={339} count={9} size={114} color="#103f3d"/>
    <Pines x={625} y={325} count={3} size={197} color="#103f3d"/>
    <path fill="#103f3d" d="M0 329Q228 286 355 360H0ZM660 298Q505 309 359 360H660Z"/>
    <g fill="none" stroke="#143c36" strokeWidth="3" strokeLinecap="round">
      <path d="M215 80q12 -2 19 8 4 -11 17 -13M266 56q9 1 14 7 4 -8 13 -10M294 97q7 0 11 5 3 -7 10 -8"/>
    </g>
  </svg>;
}
