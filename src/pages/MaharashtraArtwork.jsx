export default function MaharashtraArtwork() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <linearGradient id="dk-map-land" x2="1" y2=".3">
          <stop stopColor="#e6dfd2"/><stop offset=".28" stopColor="#f6f1e6"/>
          <stop offset=".72" stopColor="#f9f6eb"/><stop offset="1" stopColor="#e9e1d2"/>
        </linearGradient>
        <linearGradient id="dk-map-mist">
          <stop stopColor="white" stopOpacity="0"/><stop offset=".35" stopColor="white"/>
          <stop offset="1" stopColor="white" stopOpacity=".65"/>
        </linearGradient>
        <mask id="dk-map-fade"><rect x="245" y="350" width="270" height="95" fill="url(#dk-map-mist)"/></mask>
        <filter id="dk-map-terrain" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".13" numOctaves="3" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="8" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
        <filter id="dk-map-blur"><feGaussianBlur stdDeviation="6"/></filter>
        <path id="dk-map-state" d="M100 106L120 96 126 99 135 91 141 99 141 109 152 115 169 117 177 126 197 130 222 129 233 132 237 144 249 149 262 141 266 130 277 115 290 111 298 107 309 108 316 120 306 120 310 129 329 130 345 125 352 118 360 116 366 123 386 124 390 115 404 113 411 109 421 117 428 120 443 118 453 115 463 120 467 129 480 134 471 148 479 173 469 178 479 184 474 200 467 205 474 216 467 221 473 228 485 235 492 246 481 257 475 251 465 261 460 272 461 292 452 294 444 286 441 271 446 264 442 249 431 242 412 245 409 249 402 241 390 243 385 232 372 230 361 224 359 246 351 252 355 264 339 259 331 268 335 277 342 286 335 299 322 309 319 324 303 319 298 330 286 332 286 341 272 350 263 351 255 364 254 378 230 381 209 373 211 391 203 402 180 406 170 401 163 411 154 407 153 419 137 425 132 432 143 442 139 466 128 469 118 479 109 475 100 469 95 473 87 458 79 438 74 409 65 370 64 347 56 338 60 329 50 320 56 310 50 292 60 286 47 279 52 261 44 248 43 232 38 217 44 204 53 200 60 209 73 211 83 202 79 191 78 174 93 181 102 171 104 156 87 145 95 144 103 136 115 137 111 129 131 126 124 119 107 123 100 117 105 113Z"/>
        <clipPath id="dk-map-inside"><use href="#dk-map-state"/></clipPath>
        <pattern id="dk-map-roads" width="147" height="112" patternUnits="userSpaceOnUse" patternTransform="rotate(-16)">
          <path d="M0 53Q22 45 34 53T62 49Q76 41 86 53T113 58L129 48 147 53M63 0Q56 18 68 28T62 49Q46 69 60 78T63 112M0 12L28 22 34 53 24 73 35 99 63 96 91 83 113 58 119 27 147 12M60 78L24 73M68 28L96 16 119 27M91 83L115 93 129 112M129 0L119 27" fill="none" stroke="#d9bb8c" strokeWidth=".48"/>
        </pattern>
        <g id="dk-map-tower">
          <path d="M0 0V-24H-1L3 -30 4 -35 5 -30 9 -24H8V0Z"/>
          <path d="M2 -23H6V-19H2ZM3 -15H5V-6H3Z" fill="#faf7ec"/>
        </g>
        <pattern id="dk-map-windows" width="5" height="6" patternUnits="userSpaceOnUse"><rect width="2" height="3" fill="#fffdf4"/></pattern>
      </defs>
      <g filter="url(#dk-map-terrain)">
        <use href="#dk-map-state" fill="url(#dk-map-land)" stroke="#ae9065" strokeWidth="1.25"/>
        <g clipPath="url(#dk-map-inside)">
          <path d="M105 140Q60 220 98 344L123 487" stroke="#958778" opacity=".13" strokeWidth="27" filter="url(#dk-map-blur)" fill="none"/>
          <use href="#dk-map-state" fill="url(#dk-map-roads)" opacity=".62"/>
          <path d="M55 278Q132 170 181 173T272 152L342 157 408 119M72 344L105 240 152 202 181 173 220 201 247 240 314 222 356 184 413 180 458 146M86 145L139 154 181 173 195 127M77 325L129 266 169 255 247 240 277 279 311 295M79 381L171 352 198 299 247 240 266 194 342 157 370 194 429 218 480 203M115 466L114 407 146 363 129 266 118 229 77 199M132 308L179 309 240 302 286 337M282 113L314 149 314 222 343 269" fill="none" stroke="#f1bc67" strokeWidth=".7" opacity=".8"/>
        </g>
      </g>
      <g mask="url(#dk-map-fade)" fill="#88837a" opacity=".42">
        <ellipse cx="389" cy="416" rx="143" ry="13" filter="url(#dk-map-blur)"/>
        <path d="M245 414V401L265 393 273 399 284 389 298 399 303 394V415L399 417V408L415 398 428 405 441 399 453 406 468 403 483 411 504 404 517 410V421Z"/>
        <path d="M297 414V392L311 388 326 391 339 388V381H366V389L381 387 399 393V416H359V406Q352 391 345 406V416Z"/>
        <path d="M302 394H342V406H302ZM362 394H398V407H362ZM343 383H361V390H343ZM403 410H462V415H403Z" fill="url(#dk-map-windows)"/>
        <path d="M339 380L343 376H361L365 380ZM343 375L347 372H357L361 375Z"/>
        <use href="#dk-map-tower" x="324" y="405"/><use href="#dk-map-tower" x="373" y="406"/>
        <use href="#dk-map-tower" transform="translate(437 415) scale(.85)"/><use href="#dk-map-tower" transform="translate(479 418) scale(.76)"/>
        <path d="M406 416V404L410 393 414 404V416M456 416V405L462 397 468 405V416M491 416V410Q499 394 506 410V416"/>
      </g>
      <g fill="none" stroke="#e2a12d">
        <circle cx="0" cy="268" r="128" strokeWidth="2"/>
        <circle cx="166" cy="242" r="73" strokeWidth=".7"/>
        <circle cx="145" cy="300" r="72" strokeWidth=".65"/>
      </g>
    </g>
  );
}
