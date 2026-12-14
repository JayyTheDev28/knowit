import { useId } from 'react'
import { AmbientStars } from './AmbientStars'

function ClockTower() {
  return <g transform="translate(515 47)" fill="var(--hill-middle)">
    <path d="M-36 122V81h12V67l25-21 24 21v13h13V39h53v57h8V73l14-15 14 15v62Z"/>
    <path d="M28 41h73L64 1ZM-32 69H31L0 40ZM93 76h41l-21-24Z" fill="var(--hill-shadow)"/>
    <path d="M64 8v-27l18 5-18 7M15 53V36h5v22" stroke="var(--hill-middle)" strokeWidth="3"/>
    <g fill="#ffe3a4">
      <circle cx="64" cy="58" r="8"/>
      <path d="M49 91V79a4 4 0 0 1 8 0v12zm22 0V79a4 4 0 0 1 8 0v12zM-12 86V75h7v11zM3 86V75h7v11zm105 5V80h8v11Z"/>
    </g>
    <path d="M64 52v6l4 2" stroke="var(--hill-shadow)" strokeWidth="2" fill="none"/>
  </g>
}

function Ridgeline() {
  const id = useId()
  return <svg viewBox="0 0 1440 300" preserveAspectRatio="none">
    <defs>
      <path id={id} d="M0 0v-21l-27 4 18-22-13 4 16-24-10 3 16-45 16 45-10-3 16 24-13-4 18 22-23-4V0Z"/>
      <linearGradient id={id+'hill'} x2="0" y2="1">
        <stop stopColor="var(--hill-shadow)"/><stop offset="1" stopColor="var(--hill-foot)"/>
      </linearGradient>
    </defs>
    <path fill="var(--hill-far)" d="M0 17Q86 33 162 94T420 99Q520 67 660 101T929 79Q1032 55 1150 97Q1281 115 1440 38V300H0Z"/>
    <ClockTower/>
    <g fill="var(--hill-middle)">
      {[[-4,110,1.3],[42,124,.88],[69,135,.55],[370,156,.52],[409,145,.69],[436,143,.47],[477,152,.74],[667,159,.76],[692,158,.55],[727,170,.7],[1130,167,.74],[1160,173,1],[1238,134,.6],[1266,129,.86],[1295,117,.51],[1410,115,1.4]].map(([x,y,s])=>
        <use key={x} href={'#'+id} transform={`translate(${x} ${y}) scale(${s})`}/>)}
      <path d="M0 79Q90 139 226 155C365 173 438 125 548 130S787 190 891 174C1136 165 1382 101 1440 44V300H0Z"/>
    </g>
    <path fill="var(--hill-shadow)" d="M0 124C256 123 382 153 569 201S1005 252 1207 171Q1330 115 1440 114V300H0Z"/>
    <g fill={`url(#${id}hill)`}>
      <path d="M0 167Q154 121 388 193T823 246Q1093 244 1196 203T1440 118V300H0Z"/>
      {[[-9,190,1.25],[24,184,1.5],[69,202,1.05],[105,181,.67],[341,198,.61],[367,212,.86],[426,214,.55],[1125,250,.65],[1170,240,.9],[1216,232,.64],[1266,217,1.15],[1305,200,.85],[1372,186,1.65],[1411,167,1.05],[1445,169,1.9]].map(([x,y,s])=>
        <use key={x} href={'#'+id} transform={`translate(${x} ${y}) scale(${s})`}/>)}
    </g>
  </svg>
}

const lights = [[8,8,6],[4,72,10],[34,8,7],[46,33,9],[55,7,6],[51,53,6],[66,12,10],[90,10,12],[95,37,6],[92,66,9],[60,69,12],[42,58,5],[74,85,7],[31,83,8],[8,84,6],[82,17,4],[44,20,5],[64,39,5],[86,60,8]]

export function Valley() {
  const id = useId()
  return <div className="study-sky sky-cover" aria-hidden="true">
    <div className="night-light"/>
    <AmbientStars/>
    <div className="aurora">
      <svg viewBox="0 0 1440 620" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id={id} x2=".2" y2="1">
            <stop stopColor="#ffceb9" stopOpacity="0"/>
            <stop offset=".78" stopColor="#ffc3e4" stopOpacity=".53"/>
            <stop offset="1" stopColor="#fff0ca" stopOpacity="0"/>
          </linearGradient>
        </defs>
        <path fill={`url(#${id})`} d="M-22 165C292 -104 545 352 935 151Q1287 -15 1492 19V158C1194 128 1001 388 683 308S259 46-22 322Z"/>
        <path d="M-22 289Q166 57 481 203T1040 193Q1322 68 1490 102" stroke="#fff7da" opacity=".36" strokeWidth="2"/>
        <path d="M690 426Q906 500 1171 300T1480 236" stroke="#ffdda3" strokeWidth="2" opacity=".52" />
      </svg>
    </div>
    <div className="sky-far">
      <svg viewBox="0 0 1440 400" preserveAspectRatio="none">
        <defs>
          <path id={id+'bank'} d="M0 85q10-30 54-27Q65 27 99 32c27-54 108-35 112 3q46-9 66 27 42-5 60 23Z"/>
          <linearGradient id={id+'mist'} x2="0" y2="1">
            <stop stopColor="var(--cloud)"/><stop offset="1" stopColor="var(--cloud)" stopOpacity="0"/>
          </linearGradient>
        </defs>
        <g fill={`url(#${id}mist)`}>
          <use href={'#'+id+'bank'} transform="translate(-125 222) scale(1.5)"/>
          <use href={'#'+id+'bank'} transform="translate(420 264) scale(.93)"/>
          <use href={'#'+id+'bank'} transform="translate(572 216) scale(1.46)"/>
          <use href={'#'+id+'bank'} transform="translate(1197 152) scale(1.5)"/>
          <use href={'#'+id+'bank'} transform="translate(995 250) scale(1.45)"/>
          <use href={'#'+id+'bank'} transform="translate(663 58) scale(.63)"/>
          <use href={'#'+id+'bank'} transform="translate(1314 10) scale(.7)"/>
        </g>
      </svg>
    </div>
    <div className="sky-near"><Ridgeline/></div>
    <div className="lantern-dust">{lights.map(([x,y,size],i)=><i key={i}
      style={{left:x+'%',top:y+'%',width:size*2,animationDelay:-i*1.73+'s'}}/>)}</div>
  </div>
}
