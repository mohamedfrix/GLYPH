export const AVATAR_HEADWEAR = [
  "none",
  "crown",
  "wizardHat",
  "partyHat",
  "halo",
  "headphones",
  "cowboyHat",
  "flowerCrown",
  "propellerCap",
] as const;

export const AVATAR_ACCESSORIES = [
  "none",
  "sword",
  "shield",
  "staff",
  "wand",
  "boombox",
  "balloon",
  "petCat",
  "wings",
  "jetpack",
  "cape",
  "book",
  "laptop",
] as const;

export type AvatarHeadwear = (typeof AVATAR_HEADWEAR)[number];
export type AvatarAccessory = (typeof AVATAR_ACCESSORIES)[number];

type Art = { back?: boolean; svg: string };

const ART: Record<string, Art> = {
  crown: {
    svg: `
      <g data-avatar-layer="crown" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <path d="M43 29V18l7-8 7 8 7-11 7 11 7-8 7 8v11z" fill="#FFD43B"/>
        <path d="M43 29V18l7-8v19z" fill="#FFE58A" stroke="none"/>
        <path d="M64 5l7 11 7-8 7 8v11H64z" fill="#D99E00" stroke="none"/>
        <path d="M41 27h47v5H41z" fill="#D99E00"/>
        <path d="M50 29v-4l2-2 2 2v4zm11 0v-5l2-2 2 2v5zm11 0v-4l2-2 2 2v4z" fill="#3D7BFF" stroke="none"/>
        <path d="M46 32h5v2h-5zm13 0h5v2h-5zm13 0h5v2h-5z" fill="#FFF8E7" stroke="none"/>
      </g>`,
  },
  wizardHat: {
    svg: `
      <g data-avatar-layer="wizard-hat" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <path d="M21 26h86l-8 7H29z" fill="#6D3FD9"/>
        <path d="M21 26h86l-4 3H25z" fill="#8B5CF6" stroke="none"/>
        <path d="M52 27 64 2l12 25z" fill="#8B5CF6"/>
        <path d="M64 2 52 27h7l5-22z" fill="#B79BFF" stroke="none"/>
        <path d="M59 15h10v4H59z" fill="#FFD43B" stroke="none"/>
        <path d="M61 23h6v4h-6z" fill="#FFD43B" stroke="none"/>
        <path d="M55 8l1 2 2 .3-1.5 1.5.4 2-2-1-1.8 1 .3-2L52 10.3l2-.3z" fill="#FFE58A" stroke="none"/>
      </g>`,
  },
  partyHat: {
    svg: `
      <g data-avatar-layer="party-hat" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <path d="M53 28 64 1l11 27z" fill="#FF3EA5"/>
        <path d="M64 1 53 28h6L64 6z" fill="#FF9CCB" stroke="none"/>
        <path d="M59 7l-4 10h10l-3-7zM57 21l-2 5h11l-3-5z" fill="#FFD43B" stroke="none"/>
        <path d="M51 27h26v4H51z" fill="#C21872"/>
        <circle cx="64" cy="1" r="4" fill="#FFD43B"/>
      </g>`,
  },
  halo: {
    svg: `
      <g data-avatar-layer="halo" fill="none">
        <ellipse cx="64" cy="9" rx="21" ry="5" stroke="#D99E00" stroke-width="5"/>
        <ellipse cx="64" cy="8" rx="21" ry="5" stroke="#FFE58A" stroke-width="2.5"/>
      </g>`,
  },
  headphones: {
    svg: `
      <g data-avatar-layer="headphones" stroke="#111111" stroke-width="1.3" stroke-linejoin="round">
        <path d="M25 40C25 17 103 17 103 40" fill="none" stroke="#3D7BFF" stroke-width="6"/>
        <path d="M30 39C30 22 98 22 98 39" fill="none" stroke="#2457C9" stroke-width="2"/>
        <rect x="18" y="37" width="15" height="22" rx="5" fill="#3D7BFF"/>
        <rect x="21" y="40" width="8" height="15" rx="3" fill="#111111" stroke="none"/>
        <rect x="95" y="37" width="15" height="22" rx="5" fill="#3D7BFF"/>
        <rect x="99" y="40" width="8" height="15" rx="3" fill="#111111" stroke="none"/>
        <path d="M22 39h3v5h-3zm75 0h3v5h-3z" fill="#A9D6FF" stroke="none"/>
      </g>`,
  },
  cowboyHat: {
    svg: `
      <g data-avatar-layer="cowboy-hat" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <path d="M20 26h88l-9 7H29z" fill="#8A5A34"/>
        <path d="M20 26h88l-3 3H23z" fill="#A06A3B" stroke="none"/>
        <path d="M45 27V16l5-5h28l5 5v11z" fill="#A06A3B"/>
        <path d="M45 27V16l5-5v16z" fill="#C58A55" stroke="none"/>
        <path d="M66 11h17l5 5v11H66z" fill="#5C3A21" stroke="none"/>
        <path d="M45 23h42v5H45z" fill="#111111" stroke="none"/>
        <path d="M62 23h6v5h-6z" fill="#FFD43B" stroke="none"/>
      </g>`,
  },
  flowerCrown: {
    svg: `
      <g data-avatar-layer="flower-crown" stroke="#111111" stroke-width="1.1" stroke-linejoin="round">
        <path d="M38 24h52l-3 5H41z" fill="#3ECF6B"/>
        <path d="M39 24h5v5h-5zm13 0h5v5h-5zm13 0h5v5h-5zm13 0h5v5h-5z" fill="#B7E4A8" stroke="none"/>
        <g fill="#FFB3D1"><circle cx="43" cy="21" r="5"/><circle cx="61" cy="18" r="5"/><circle cx="82" cy="22" r="5"/></g>
        <g fill="#FF3EA5"><circle cx="43" cy="21" r="2"/><circle cx="61" cy="18" r="2"/><circle cx="82" cy="22" r="2"/></g>
        <g fill="#FFD43B"><circle cx="52" cy="20" r="4"/><circle cx="72" cy="19" r="4"/></g>
      </g>`,
  },
  propellerCap: {
    svg: `
      <g data-avatar-layer="propeller-cap" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <path d="M39 28v-7c0-8 50-8 50 0v7z" fill="#FF5A5F"/>
        <path d="M39 28v-7c0-8 22-8 28-5v12z" fill="#FF8A8D" stroke="none"/>
        <path d="M35 27h58v4H35z" fill="#C62828"/>
        <path d="M60 8h8v4h-8z" fill="#111111"/>
        <path d="M22 9h84v3H22z" fill="#3D7BFF"/>
        <path d="M22 9h10v3H22z" fill="#FFD43B" stroke="none"/>
        <path d="M97 9h9v3h-9z" fill="#FFD43B" stroke="none"/>
        <circle cx="64" cy="10" r="3" fill="#FFD43B"/>
      </g>`,
  },
  sword: {
    svg: `
      <g data-avatar-layer="sword" transform="translate(11 33) scale(1.22)" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <path d="M14 0h8l3 8v32H11V8z" fill="#D9E2EC"/>
        <path d="M14 0h4v40h-4z" fill="#F5F8FB" stroke="none"/>
        <path d="M20 0h2l3 8v32h-3z" fill="#8A9BAE" stroke="none"/>
        <path d="M7 40h21v5H7z" fill="#FFD43B"/>
        <path d="M7 40h21v2H7z" fill="#FFE58A" stroke="none"/>
        <path d="M14 45h7v15h-7z" fill="#8A5A34"/>
        <path d="M14 45h3v15h-3z" fill="#A06A3B" stroke="none"/>
        <path d="M12 60h11v4H12z" fill="#FFD43B"/>
        <circle cx="17.5" cy="64" r="3" fill="#FF3EA5"/>
      </g>`,
  },
  shield: {
    svg: `
      <g data-avatar-layer="shield" transform="translate(-3 1) scale(1.1)" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <path d="M10 78h27v20l-4 9-9 7-9-7-5-9z" fill="#3D7BFF"/>
        <path d="M10 78h8v29l-4-3-4-6z" fill="#A9D6FF" stroke="none"/>
        <path d="M29 78h8v20l-4 9-4 3z" fill="#2457C9" stroke="none"/>
        <path d="M13 82h21v15l-3 7-7 5-7-5-4-7z" fill="#FFD43B"/>
        <path d="M13 82h7v24l-3-2-4-7z" fill="#FFE58A" stroke="none"/>
        <path d="M23 87l3 7h7l-5 5 2 7-7-4-6 4 2-7-5-5h7z" fill="#FF3EA5" stroke="none"/>
      </g>`,
  },
  staff: {
    svg: `
      <g data-avatar-layer="staff" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <path d="M97 43h7v78h-7z" fill="#8A5A34"/>
        <path d="M97 43h3v78h-3z" fill="#A06A3B" stroke="none"/>
        <path d="M96 44h9v5h-9z" fill="#5C3A21"/>
        <circle cx="100.5" cy="34" r="10" fill="#3D7BFF"/>
        <circle cx="100.5" cy="34" r="6" fill="#A9D6FF"/>
        <circle cx="98" cy="31" r="2" fill="#FFF8E7" stroke="none"/>
        <path d="M100.5 22v-4M100.5 50v-4M88.5 34h-4M112.5 34h4" stroke="#FFD43B" stroke-width="2"/>
      </g>`,
  },
  wand: {
    svg: `
      <g data-avatar-layer="wand" stroke="#111111" stroke-width="1.1" stroke-linejoin="round">
        <path d="M91 87l8-31h4l-8 31z" fill="#8A5A34"/>
        <path d="M101 50l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#FFD43B"/>
        <path d="M101 50l3 6 7 1-5 5 1 7-6-3z" fill="#FFE58A" stroke="none"/>
        <circle cx="101" cy="58" r="2" fill="#FF3EA5" stroke="none"/>
      </g>`,
  },
  boombox: {
    svg: `
      <g data-avatar-layer="boombox" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <rect x="90" y="84" width="34" height="23" rx="3" fill="#FF8A3D"/>
        <rect x="93" y="87" width="14" height="16" rx="2" fill="#111111"/>
        <rect x="96" y="90" width="8" height="10" rx="1" fill="#FFF8E7" stroke="none"/>
        <rect x="110" y="87" width="11" height="6" fill="#FFD43B"/>
        <rect x="110" y="96" width="11" height="4" fill="#FF3EA5" stroke="none"/>
        <path d="M110 84v-9h6v9" fill="none" stroke="#111111" stroke-width="2"/>
        <circle cx="97" cy="95" r="1.7" fill="#111111" stroke="none"/>
        <path d="M112 84h6v23h-6z" fill="#FFB38A" stroke="none"/>
      </g>`,
  },
  balloon: {
    svg: `
      <g data-avatar-layer="balloon" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <path d="M105 37c0-12 15-12 15 0 0 8-5.5 12-7.5 15h-1c-2-3-6.5-7-6.5-15z" fill="#FF3EA5"/>
        <path d="M105 37c0-12 5-12 7.5-8v14c0 4-2.5 6-3.5 9-2-3-4-7-4-15z" fill="#FF9CCB" stroke="none"/>
        <path d="M112 52l2.5 4-2.5 4" fill="none"/>
        <path d="M112 60c-3 10 4 14 0 25" fill="none" stroke="#111111"/>
        <path d="M108 28c-2 2-4 5-4 8" fill="none" stroke="#FFF8E7" stroke-width="1.5"/>
      </g>`,
  },
  petCat: {
    svg: `
      <g data-avatar-layer="pet-cat" transform="translate(2 100)" stroke="#111111" stroke-width="1.3" stroke-linejoin="round">
        <path d="M10 8h16v12H10z" fill="#111111"/>
        <path d="M12 8h6v12h-6z" fill="#2B2B2B" stroke="none"/>
        <path d="M7 2h11v10H7z" fill="#111111"/>
        <path d="M7 2l-2-5 5 3zm11 0 2-5-5 3z" fill="#111111"/>
        <path d="M8 4h3v3H8zm5 0h3v3h-3z" fill="#B7E4A8" stroke="none"/>
        <path d="M11 9h3v2h-3z" fill="#FF3EA5" stroke="none"/>
        <path d="M12 15h2v2h-2z" fill="#FFF8E7" stroke="none"/>
        <path d="M9 20h3v3H9zm6 0h3v3h-3z" fill="#FFF8E7" stroke="none"/>
        <path d="M26 10c7-3 10 4 3 7" fill="none" stroke="#111111" stroke-width="3"/>
      </g>`,
  },
  wings: {
    back: true,
    svg: `
      <g data-avatar-layer="wings" stroke="#111111" stroke-width="1.3" stroke-linejoin="round">
        <path d="M38 72C29 57 16 47 2 35c1 9-1 15-3 21 7 2 12 6 15 11-2 5-4 9-6 13 8-2 13 0 17 5 2-3 6-4 9-2 1-4 2-7 4-11z" fill="#FFF8E7"/>
        <path d="M37 70C27 56 15 46 3 36c1 8-1 13-2 18 6 2 11 5 14 10-2 4-4 8-5 11 6-1 11 0 15 4 2-3 5-4 8-2 1-3 2-6 4-7z" fill="#FFD43B" stroke="none"/>
        <path d="M22 47c-4 4-7 8-8 13M27 57c-4 2-8 5-10 9M31 68c-3 3-5 6-6 10M17 61c4 2 7 6 8 11M24 72c3 0 5 2 6 5" fill="none" stroke="#D99E00" stroke-width="1.1"/>
        <path d="M90 72c9-15 22-25 36-37-1 9 1 15 3 21-7 2-12 6-15 11 2 5 4 9 6 13-8-2-13 0-17 5-2-3-6-4-9-2-1-4-2-7-4-11z" fill="#FFF8E7"/>
        <path d="M91 70c10-14 22-24 34-34-1 8 1 13 2 18-6 2-11 5-14 10 2 4 4 8 5 11-6-1-11 0-15 4-2-3-5-4-8-2-1-3-2-6-4-7z" fill="#FFD43B" stroke="none"/>
        <path d="M106 47c4 4 7 8 8 13M101 57c4 2 8 5 10 9M97 68c3 3 5 6 6 10M111 61c-4 2-7 6-8 11M104 72c-3 0-5 2-6 5" fill="none" stroke="#D99E00" stroke-width="1.1"/>
      </g>`,
  },
  jetpack: {
    back: true,
    svg: `
      <g data-avatar-layer="jetpack" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <rect x="26" y="58" width="14" height="42" rx="5" fill="#3D7BFF"/>
        <rect x="29" y="62" width="6" height="32" rx="2" fill="#A9D6FF" stroke="none"/>
        <rect x="88" y="58" width="14" height="42" rx="5" fill="#3D7BFF"/>
        <rect x="93" y="62" width="6" height="32" rx="2" fill="#A9D6FF" stroke="none"/>
        <path d="M33 58h4v-8h-4zm58 0h-4v-8h4z" fill="#8A9BAE"/>
        <path d="M31 98h6l-2 12h-2zM91 98h6l-2 12h-2z" fill="#FFD43B"/>
        <path d="M32 98h2l-1 8h-1zM92 98h2l-1 8h-1z" fill="#FFF8E7" stroke="none"/>
        <circle cx="33" cy="56" r="4" fill="#FF3EA5"/>
        <circle cx="95" cy="56" r="4" fill="#FF3EA5"/>
        <path d="M33 69h6v3h-6zm56 0h6v3h-6z" fill="#5C3A21" stroke="none"/>
      </g>`,
  },
  cape: {
    back: true,
    svg: `
      <g data-avatar-layer="cape" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <path d="M35 76h58l13 45H22z" fill="#FF3EA5"/>
        <path d="M35 76h28l-3 45H22z" fill="#FF9CCB" stroke="none"/>
        <path d="M74 76h19l13 45H71z" fill="#C21872" stroke="none"/>
        <path d="M41 76l-3-5h52l-3 5z" fill="#FFD43B"/>
      </g>`,
  },
  book: {
    svg: `
      <g data-avatar-layer="book" stroke="#111111" stroke-width="1.1" stroke-linejoin="round">
        <path d="M8 82h24v22H8z" fill="#3D7BFF"/>
        <path d="M8 82h12v22H8z" fill="#A9D6FF" stroke="none"/>
        <path d="M11 86h6v3h-6zm0 6h6v3h-6zm0 6h6v3h-6z" fill="#FFF8E7" stroke="none"/>
        <path d="M20 85h9v4h-9z" fill="#FFD43B"/>
        <path d="M8 104h24v4H8z" fill="#2457C9"/>
      </g>`,
  },
  laptop: {
    svg: `
      <g data-avatar-layer="laptop" stroke="#111111" stroke-width="1.2" stroke-linejoin="round">
        <rect x="91" y="92" width="30" height="18" rx="2" fill="#D9E2EC"/>
        <rect x="94" y="95" width="24" height="12" fill="#A9D6FF"/>
        <path d="M94 95l6-6h12l6 6z" fill="#FFF8E7"/>
        <path d="M88 110h35v3H88z" fill="#8A9BAE"/>
        <path d="M97 99h18v2H97zm0 4h13v2H97z" fill="#3D7BFF" stroke="none"/>
      </g>`,
  },
};

export function avatarArt(headwear: string, accessory: string): { back: string; front: string } {
  const hat = ART[headwear];
  const item = ART[accessory];
  let back = "";
  let front = "";
  if (item?.back) back += item.svg;
  if (hat) front += hat.svg;
  if (item && !item.back) front += item.svg;
  return { back, front };
}
