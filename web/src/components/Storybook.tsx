import { useId } from 'react'
import { BrandLogo } from './BrandLogo'
import { Mascot } from './Mascot'

/** Each half shares the same curved fore edge. Only the illustration moves. */
function OpenBook() {
  const id = useId()
  return <svg className="open-book" viewBox="0 0 600 510" fill="none" strokeLinejoin="round">
    <defs>
      <linearGradient id={id+'page'}>
        <stop stopColor="#fff0cd"/><stop offset=".14" stopColor="#fff9e8"/>
        <stop offset=".8" stopColor="#fff4dc"/><stop offset="1" stopColor="#deb89d"/>
      </linearGradient>
      <linearGradient id={id+'cloth'} x2="0" y2="1">
        <stop stopColor="#997be3"/><stop offset="1" stopColor="#523887"/>
      </linearGradient>
      <g id={id+'half'}>
        <path d="M300 431Q189 381 46 407Q38 407 39 395L68 303Q71 296 80 296Q201 277 300 321" fill={`url(#${id}cloth)`} stroke="#392457" strokeWidth="6"/>
        <path d="M299 422Q175 378 51 397" stroke="#bb99ee" strokeWidth="4"/>
        <path d="M300 415Q200 373 61 389L82 301Q203 280 300 326" fill="#efc698" stroke="#573758" strokeWidth="4"/>
        {[0,5,10,15].map(d=><path key={d} transform={'translate('+d*.38+' '+(-d)+')'} d="M69 383Q204 366 293 407" stroke="#bd8c75" strokeWidth="1.7"/>)}
        <path d="M300 404Q201 349 66 371L92 289Q196 270 300 318" fill="#ffe2b0" stroke="#664054" strokeWidth="3.5"/>
        <path d="M300 400Q201 337 72 362L99 281Q187 258 300 315" fill="#fff3de" stroke="#664054" strokeWidth="3.5"/>
        <path d="M300 397Q204 325 81 351L113 274Q205 252 300 311" fill={`url(#${id}page)`} stroke="#543452" strokeWidth="4"/>
        <path d="M111 319Q193 302 256 337M117 305Q184 289 256 323M107 333Q157 323 204 332" stroke="#e6c5aa" strokeWidth="3" strokeLinecap="round"/>
      </g>
    </defs>
    <path d="M271 404v25q30 32 58 0v-25" fill="#543784" stroke="#392457" strokeWidth="5"/>
    <use href={'#'+id+'half'}/>
    <use href={'#'+id+'half'} transform="translate(600) scale(-1 1)"/>
    <path d="M283 429q17 9 34 0M300 327v67" stroke="#573556" strokeWidth="3"/>
    <path d="M434 362q17 22 1 53-12 21-3 47l-24-22-22 12q-1-20 16-46 16-24 6-39z" fill="#f77981" stroke="#5d344f" strokeWidth="4"/>
    <path d="M427 372q8 16-11 47" stroke="#ffb397" strokeWidth="4" strokeLinecap="round"/>
    <path d="M177 378q7-15 2-22l-37 2-7 21Z" fill="#77d0c4" stroke="#55364d" strokeWidth="3"/>
    <ellipse cx="303" cy="346" rx="142" ry="16" fill="#7b4a6c" opacity=".16"/>
  </svg>
}

function SchoolSupplies() {
  return <div className="school-supplies">
    <svg className="paper-plane" viewBox="0 0 180 119" fill="none">
      <path d="M2 109C74 109 78 47 48 62S68 130 123 46" stroke="currentColor" strokeWidth="2" strokeDasharray="5 6" strokeLinecap="round"/>
      <g stroke="#554780" strokeWidth="3.2" strokeLinejoin="round">
        <path d="M85 31 173 5 142 77 121 52 107 60 108 40Z" fill="#fff6e4"/>
        <path d="M108 40 173 5 121 52 107 60Z" fill="#bc9beb"/>
        <path d="M116 46 173 5 121 52 107 60Z" fill="#8267c2"/>
      </g>
    </svg>
    <svg className="floating-cards" viewBox="0 0 120 103" stroke="#523a65" strokeWidth="3.6" strokeLinejoin="round">
      <g transform="rotate(-20 56 50)"><rect x="12" y="14" width="78" height="60" rx="8" fill="#8cddce"/><path d="M25 31h40M25 43h48" stroke="#458584"/></g>
      <g transform="rotate(9 63 58)">
        <rect x="31" y="28" width="80" height="58" rx="8" fill="#f9be92"/>
        <rect x="31" y="23" width="80" height="58" rx="8" fill="#fff2cb"/>
        <path d="M61 43a10 9 0 1 1 14 9q-5 2-5 7m0 10v1" strokeWidth="6" fill="none" strokeLinecap="round"/>
      </g>
    </svg>
    <svg className="sky-pencil" viewBox="0 0 49 156" strokeWidth="3.6" stroke="#593858" strokeLinejoin="round">
      <path d="M10 118V15Q10 4 24 4t14 11v103l-14 33Z" fill="#ffbd61"/>
      <path d="M16 26v93" stroke="#ffe69a" strokeWidth="7"/>
      <path d="M32 26v93" stroke="#e7884f" strokeWidth="7"/>
      <path d="M10 117l7-6 7 6 7-6 7 6-14 34z" fill="#ffe3b9"/>
      <path d="M18 138h12l-6 13z" fill="#593858"/>
      <path d="M10 26V15Q10 4 24 4t14 11v11z" fill="#ff8c97"/>
      <rect x="8" y="23" width="32" height="13" rx="3" fill="#b0c7da"/>
    </svg>
  </div>
}

export function Storybook() {
  return <div className="storybook" aria-hidden="true">
    <div className="sky-disc"/>
    <svg className="star-trail" viewBox="0 0 600 510" fill="none">
      <path d="M84 323C-26 231 191 168 340 98S603 93 536 170" stroke="currentColor" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round"/>
      <path d="M487 56c-52-22-92-5-149 18" stroke="currentColor" strokeWidth="2" opacity=".7"/>
    </svg>
    <SchoolSupplies/>
    <div className="flying-volume">
      <OpenBook/>
      <div className="cover-mascot"><BrandLogo size="hero" artworkOnly/></div>
    </div>
  </div>
}

export function ReadingPerch() {
  return <div className="reading-perch" data-mascot-host aria-hidden="true">
    <Mascot variant="tabby-reading" size="medium" mobileSize="small" motion="sway" reaction="hover" eager/>
    <svg viewBox="0 0 168 63" fill="none" stroke="#493061" strokeWidth="3.8" strokeLinejoin="round">
      <path d="M146 33H21q-17 0-17 13t17 13h125Z" fill="#8a6acf"/>
      <path d="M145 37H36q-7 9 0 17h109q-5-8 0-17Z" fill="#ffebbf"/>
      <path d="M20 34v23m114-14H87" stroke="#d6a17e" strokeWidth="2.5"/>
      <g transform="rotate(3 90 20)">
        <path d="M23 6h124q15 0 15 12t-15 12H23Z" fill="#f99494"/>
        <path d="M25 10h102q7 7 0 15H25q5-8 0-15Z" fill="#fff0d6"/>
        <path d="M143 8v19" stroke="#ffdb94"/>
      </g>
    </svg>
  </div>
}
