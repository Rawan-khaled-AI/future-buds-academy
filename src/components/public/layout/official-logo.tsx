import {useId} from "react";

// Original artwork, displayed without the white matte. On a dark background
// only the navy ink receives a cream accessibility treatment; orange is unchanged.
export function OfficialLogo({label}:{label:string}){
  const id=useId();
  const clean=id+"-clean",orange=id+"-orange",navy=id+"-navy";
  return <svg role="img" aria-label={label} className="official-logo" viewBox="195 310 700 440" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id={clean} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -4 -4 -4 0 11.6"/>
      </filter>
      <filter id={orange} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  3.5 0 -3.5 0 -.035"/>
      </filter>
      <filter id={navy} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
        <feColorMatrix type="matrix" values="0 0 0 0 .973  0 0 0 0 .953  0 0 0 0 .925  -9 0 9 0 -.045"/>
      </filter>
    </defs>
    <image className="official-logo-light" href="/brand/logo.webp" width="1080" height="1063" filter={`url(#${clean})`}/>
    <g className="official-logo-dark">
      <image href="/brand/logo.webp" width="1080" height="1063" filter={`url(#${orange})`}/>
      <image href="/brand/logo.webp" width="1080" height="1063" filter={`url(#${navy})`}/>
    </g>
  </svg>;
}
