import React from 'react';
import { HAIR_COLORS, SKIN_TONES } from '../data/characters';

export default function Avatar({ character, className = '' }) {
  // Custom uploaded photo character
  if (character.image) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden rounded-xl ${className}`}
        style={{ background: character.bg || '#F1F5F9' }}
      >
        <img
          src={character.image}
          alt={character.name}
          className="w-full h-full object-cover select-none pointer-events-none"
          draggable={false}
        />
      </div>
    );
  }

  const isMale = character.gender === 'male';
  const skin = SKIN_TONES[character.skin] || SKIN_TONES.warm;
  const hair = HAIR_COLORS[character.hairColor] || HAIR_COLORS.black;
  const shirt = character.shirt || (isMale ? '#2563EB' : '#DB2777');
  const hatColor = character.hatColor || '#1E3A8A';
  const bg = character.bg || '#E2E8F0';
  const { hairStyle, glasses, hat, beard, mustache, earrings, smile } = character;

  return (
    <svg
      viewBox="0 0 120 120"
      className={`w-full h-full rounded-xl select-none ${className}`}
      style={{ background: bg }}
      aria-label={character.name}
    >
      {/* Subtle decorative halo */}
      <circle cx="60" cy="60" r="45" fill="rgba(255,255,255,0.48)" />

      {/* Back hair (female styles mostly) */}
      {hairStyle === 'long' && (
        <path
          d="M25 54 C22 20, 98 20, 95 54 L99 108 C84 114, 36 114, 21 108 Z"
          fill={hair}
        />
      )}
      {hairStyle === 'bob' && (
        <path
          d="M27 52 C24 22, 96 22, 93 52 L96 81 C86 87, 34 87, 24 81 Z"
          fill={hair}
        />
      )}
      {hairStyle === 'ponytail' && (
        <>
          <path
            d="M84 36 C103 34, 110 62, 96 82 C92 66, 86 56, 80 48 Z"
            fill={hair}
          />
          <circle cx="85" cy="36" r="5.5" fill="#F43F5E" />
          <path d="M85 36 L95 30 L93 40 Z" fill="#FB7185" />
        </>
      )}
      {hairStyle === 'bun' && !hat && (
        <>
          <circle cx="60" cy="18" r="14" fill={hair} />
          <rect x="49" y="26" width="22" height="5" rx="2.5" fill="#F43F5E" />
        </>
      )}
      {hairStyle === 'curly' && !isMale && (
        <g fill={hair}>
          <circle cx="30" cy="44" r="13" />
          <circle cx="90" cy="44" r="13" />
          <circle cx="27" cy="60" r="12" />
          <circle cx="93" cy="60" r="12" />
          <circle cx="29" cy="76" r="11" />
          <circle cx="91" cy="76" r="11" />
          <circle cx="43" cy="27" r="13" />
          <circle cx="60" cy="22" r="14" />
          <circle cx="77" cy="27" r="13" />
        </g>
      )}
      {hairStyle === 'curly' && isMale && !hat && (
        <g fill={hair}>
          <circle cx="39" cy="31" r="10" />
          <circle cx="52" cy="26" r="11" />
          <circle cx="68" cy="26" r="11" />
          <circle cx="81" cy="31" r="10" />
          <circle cx="34" cy="41" r="7" />
          <circle cx="86" cy="41" r="7" />
        </g>
      )}

      {/* Shoulders & Shirt */}
      {isMale ? (
        <g>
          {/* Broad squared male shoulders */}
          <path
            d="M11 122 C11 94, 24 88, 60 88 C96 88, 109 94, 109 122 Z"
            fill={shirt}
          />
          {/* Crisp polo/shirt collar + placket */}
          <path d="M44 88 L60 103 L76 88 Z" fill="rgba(255,255,255,0.9)" />
          <path d="M41 88 L50 101 L60 95 L48 86 Z" fill="rgba(255,255,255,0.35)" />
          <path d="M79 88 L70 101 L60 95 L72 86 Z" fill="rgba(255,255,255,0.35)" />
          <circle cx="60" cy="108" r="2" fill="rgba(255,255,255,0.85)" />
          <circle cx="60" cy="115" r="2" fill="rgba(255,255,255,0.85)" />
        </g>
      ) : (
        <g>
          {/* Slimmer sloping female shoulders */}
          <path
            d="M22 122 C22 97, 37 89, 60 89 C83 89, 98 97, 98 122 Z"
            fill={shirt}
          />
          {/* Soft rounded blouse neckline */}
          <path
            d="M44 89 Q60 106 76 89"
            fill="none"
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Subtle necklace pendant */}
          <circle cx="60" cy="99" r="3" fill="#FDE047" stroke="#D97706" strokeWidth="1" />
        </g>
      )}

      {/* Neck (thicker for male, slimmer for female) */}
      {isMale ? (
        <>
          <rect x="48" y="73" width="24" height="19" rx="5" fill={skin} />
          <path d="M48 79 C54 85, 66 85, 72 79 L72 73 L48 73 Z" fill="rgba(0,0,0,0.1)" />
        </>
      ) : (
        <>
          <rect x="52" y="73" width="16" height="19" rx="6" fill={skin} />
          <path d="M52 78 C56 83, 64 83, 68 78 L68 73 L52 73 Z" fill="rgba(0,0,0,0.08)" />
        </>
      )}

      {/* Ears */}
      <circle cx={isMale ? 30 : 34} cy="56" r={isMale ? 7.2 : 6.2} fill={skin} />
      <circle cx={isMale ? 90 : 86} cy="56" r={isMale ? 7.2 : 6.2} fill={skin} />

      {/* Earrings */}
      {earrings && (
        <g>
          <circle cx={isMale ? 29 : 32} cy="64" r={isMale ? 3 : 4.2} fill="#FBBF24" stroke="#B45309" strokeWidth="1.4" />
          <circle cx={isMale ? 91 : 88} cy="64" r={isMale ? 3 : 4.2} fill="#FBBF24" stroke="#B45309" strokeWidth="1.4" />
        </g>
      )}

      {/* Face shape (stronger square jaw for male, softer oval for female) */}
      {isMale ? (
        <path
          d="M31 44 C31 28, 89 28, 89 44 L88 66 C88 79, 77 84, 60 84 C43 84, 32 79, 32 66 Z"
          fill={skin}
        />
      ) : (
        <ellipse cx="60" cy="56" rx="26" ry="28" fill={skin} />
      )}

      {/* Rosy cheeks ONLY for female (helps visually distinguish immediately) */}
      {!isMale && (
        <>
          <ellipse cx="43" cy="61" rx="6" ry="3.2" fill="rgba(244,63,94,0.28)" />
          <ellipse cx="77" cy="61" rx="6" ry="3.2" fill="rgba(244,63,94,0.28)" />
        </>
      )}

      {/* Beard (full lower jaw, male only) */}
      {beard && (
        <path
          d="M32 58 C32 78, 42 88, 60 88 C78 88, 88 78, 88 58 L82 58 C81 71, 73 78, 60 78 C47 78, 39 71, 38 58 Z"
          fill={hair}
        />
      )}

      {/* Front hair styles */}
      {hairStyle === 'short' && !hat && (
        <path
          d="M30 47 C29 22, 91 22, 90 47 C84 36, 68 33, 52 38 C42 40, 35 42, 30 47 Z"
          fill={hair}
        />
      )}
      {hairStyle === 'spiky' && !hat && (
        <path
          d="M30 47 L34 26 L44 33 L52 18 L63 30 L74 19 L81 32 L90 28 L90 47 C79 38, 41 38, 30 47 Z"
          fill={hair}
        />
      )}
      {(hairStyle === 'long' || hairStyle === 'bob' || hairStyle === 'ponytail' || hairStyle === 'bun') && !hat && (
        <path
          d="M33 48 C33 27, 87 27, 87 48 C81 37, 70 36, 60 40 C50 36, 39 37, 33 48 Z"
          fill={hair}
        />
      )}
      {hairStyle === 'bald' && !hat && (
        <ellipse cx="52" cy="36" rx="10" ry="4.2" fill="rgba(255,255,255,0.46)" />
      )}

      {/* Hat */}
      {hat && (
        <g>
          {hairStyle !== 'bald' && (
            <>
              <rect x={isMale ? 30 : 33} y="41" width="6" height="10" rx="2" fill={hair} />
              <rect x={isMale ? 84 : 81} y="41" width="6" height="10" rx="2" fill={hair} />
            </>
          )}
          <path d="M31 38 C31 14, 89 14, 89 38 Z" fill={hatColor} />
          <rect x="31" y="32" width="58" height="6" rx="2" fill="#FBBF24" />
          <rect x="20" y="36" width="80" height="7" rx="3.5" fill={hatColor} />
        </g>
      )}

      {/* Eyebrows (thick straighter for male, thinner arched for female) */}
      {isMale ? (
        <g stroke={hair} strokeWidth="4" strokeLinecap="round" fill="none">
          <line x1="40" y1="45" x2="53" y2="46" />
          <line x1="67" y1="46" x2="80" y2="45" />
        </g>
      ) : (
        <g stroke={hair} strokeWidth="2.2" strokeLinecap="round" fill="none">
          <path d="M42 46 Q48 41.5 54 45.5" />
          <path d="M66 45.5 Q72 41.5 78 46" />
        </g>
      )}

      {/* Eyes + female eyelashes */}
      {!isMale && (
        <g stroke="#1E293B" strokeWidth="2" strokeLinecap="round">
          <line x1="45" y1="51.5" x2="41.5" y2="49" />
          <line x1="47.5" y1="50.5" x2="45.5" y2="47.5" />
          <line x1="75" y1="51.5" x2="78.5" y2="49" />
          <line x1="72.5" y1="50.5" x2="74.5" y2="47.5" />
        </g>
      )}
      <circle cx="48" cy="53.5" r="3.4" fill="#1E293B" />
      <circle cx="49" cy="52.3" r="1.1" fill="#FFFFFF" />
      <circle cx="72" cy="53.5" r="3.4" fill="#1E293B" />
      <circle cx="73" cy="52.3" r="1.1" fill="#FFFFFF" />

      {/* Glasses */}
      {glasses && (
        <g fill="rgba(255,255,255,0.22)" stroke="#1E293B" strokeWidth="2.6">
          <rect x="38" y="46.5" width="19" height="14" rx={isMale ? 3 : 7} />
          <rect x="63" y="46.5" width="19" height="14" rx={isMale ? 3 : 7} />
          <line x1="57" y1="52.5" x2="63" y2="52.5" />
          <line x1={isMale ? 31 : 34} y1="51.5" x2="38" y2="51.5" />
          <line x1="82" y1="51.5" x2={isMale ? 89 : 86} y2="51.5" />
        </g>
      )}

      {/* Nose */}
      <path
        d={isMale ? 'M60 54 L57.5 62.5 Q60 64.5 62.5 62.5' : 'M60 55 L58.5 61 Q60 62.5 61.5 61'}
        fill="none"
        stroke="rgba(0,0,0,0.22)"
        strokeWidth={isMale ? '2.4' : '1.9'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Mouth (lipstick rose for female, clean stroke/smile for male) */}
      {smile ? (
        <path
          d="M50 68 Q60 77 70 68 Z"
          fill="#FFFFFF"
          stroke={isMale ? '#7C2D12' : '#E11D48'}
          strokeWidth={isMale ? '2.2' : '2.6'}
          strokeLinejoin="round"
        />
      ) : isMale ? (
        <path
          d="M52 70.5 L68 70.5"
          fill="none"
          stroke="#7C2D12"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M52 69.5 Q56 67 60 69.5 Q64 67 68 69.5 Q60 74.5 52 69.5 Z"
          fill="#F43F5E"
        />
      )}

      {/* Mustache (male only) */}
      {mustache && (
        <path
          d="M45 66 Q52.5 59.5 60 65 Q67.5 59.5 75 66 Q68.5 69.5 60 66 Q51.5 69.5 45 66 Z"
          fill={hair}
        />
      )}
    </svg>
  );
}
