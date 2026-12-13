const ink='#1e1b3a',yellow='#ffd463',coral='#ff8268',green='#63ca86',mint='#8ce4c8';
const seq=(n:number)=>Array.from({length:n},(_,i)=>i);
export function SpecimenIcon({index}:{index:number}){
  return <svg viewBox="0 0 76 58" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {[
      <g transform="rotate(29 38 30)">
        <path d="M26 42C23 21 29 3 38 3S52 17 50 42Z" fill={yellow}/>
        {seq(5).map(i=><path key={i} d={`M28 ${12+i*5}q10 -4 20 0`} strokeWidth="1.3"/>)}
        <path d="M36 5Q32 11 35 36M41 6Q45 19 42 36" strokeWidth="1.4"/>
        <path d="M35 54Q37 40 23 36L15 23Q35 26 43 42L42 54Z" fill={mint}/>
        <path d="M31 50Q37 44 41 32Q48 18 59 16Q54 26 54 36Q51 49 31 50Z" fill={green}/>
        <path d="M35 49L49 32M29 34L36 42" strokeWidth="1.4"/>
      </g>,
      <g><path d="M17 42Q10 7 66 7Q64 46 36 46Q24 47 17 42Z" fill={green}/>
        <path d="M9 51Q26 32 57 14M30 32L32 19M42 24L44 15M24 38L39 40M37 29L53 31" />
        <path d="M22 30Q26 18 39 14" strokeWidth="3" stroke="#b2ef92"/></g>,
      <g transform="translate(6 9)">
        <path d="M3 9L45 0L62 9V34L20 42L3 34Z" fill="#aff2c9"/>
        <path d="M3 9L20 17L62 9L45 0Z" fill={green}/>
        <path d="M20 17V42M4 15L20 23L61 15M4 28L20 35L61 27M11 14V36M32 16V38M47 13V35" strokeWidth="1.4"/>
        {seq(3).map(i=><ellipse key={i} cx={26+i*14} cy={29-i*3} rx="3" ry="4" fill={i===1?yellow:green} strokeWidth="1.25"/>)}
      </g>,
      <g transform="rotate(-14 38 28)">
        <path d="M8 23Q10 16 24 9L49 9Q65 13 67 21V35Q67 40 51 48L23 48Q9 43 8 38Z" fill={yellow}/>
        <path d="M9 24L23 34Q27 37 48 35Q58 32 66 22M24 36V46M50 35V47"/>
        <path d="M13 21L25 12H48L62 20L50 31H25Z" fill={mint}/>
        <ellipse cx="28" cy="23" rx="7" ry="6" fill={coral}/><path d="M43 18l8 1M40 27l6 -1" strokeWidth="3" stroke="#1e8655"/>
      </g>,
      <g transform="rotate(-23 38 28)">
        <ellipse cx="38" cy="29" rx="29" ry="16" fill={green}/><ellipse cx="38" cy="26" rx="28" ry="13" fill="#b6ed96"/>
        <path d="M15 26H61"/>
        {seq(3).map(i=><g key={i} fill={green}>{seq(3).map(j=><ellipse key={j} cx={23+i*15} cy={30-j*4} rx="6" ry="3.2" strokeWidth="1.5"/>)}</g>)}
      </g>,
      <g transform="rotate(9 38 29)">{seq(5).map(i=><path key={i} d={`M17 ${38-i*7}a21 7 0 0 0 42 0v5a21 7 0 0 1 -42 0Z`} fill={i%2?mint:green}/>)}<ellipse cx="38" cy="10" rx="21" ry="7" fill={mint}/></g>,
      <g><path d="M5 37H71V45H5Z" fill={mint}/>{seq(8).map(i=><g key={i}><circle cx={7+i*9} cy="36" r="3" fill={green} strokeWidth="1.4"/><circle cx={7+i*9} cy="46" r="3" fill={green} strokeWidth="1.4"/></g>)}
        <path d="M33 19H42V52H33Z" fill={yellow}/><rect x="24" y="32" width="27" height="17" rx="5" fill={coral}/>
        {seq(3).map(i=><ellipse key={i} cx={26+11*i} cy="15" rx="8" ry="11" fill={i===1?yellow:coral} />)}<path d="M55 8H63M59 4V12M9 20H15M12 17V23"/></g>
    ][index]}
  </svg>
}
