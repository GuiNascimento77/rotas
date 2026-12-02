import { BedDouble, Compass, MapPin, Plane, Route, Star } from "lucide-react";

export function SideMap({ side }: { side: "left" | "right" }) {
  const left = side === "left";
  return (
    <div className={`side-map side-map--${side}`} aria-hidden="true">
      <svg viewBox="0 0 450 480" fill="none" preserveAspectRatio="none">
        <defs>
          <pattern id={`dots-${side}`} width="17" height="17" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#9ec8fa" opacity=".58" />
          </pattern>
          <clipPath id={`land-${side}`}>
            <path
              d={
                left
                  ? "M0 38C92 18 181 48 203 108c17 48 84 61 121 101 45 48 21 102-32 123-43 17-88 20-105 56-25 51-87 65-187 52Z"
                  : "M450 24c-74-13-164-4-201 52-28 40-18 56-73 76-72 26-139 43-139 116 0 68 65 101 133 103 57 2 86-7 126 27 43 37 93 54 154 44Z"
              }
            />
          </clipPath>
        </defs>
        <g clipPath={`url(#land-${side})`}>
          <rect width="450" height="480" fill="#eaf5ff" />
          <rect width="450" height="480" fill={`url(#dots-${side})`} />
          <g stroke="#c8e2fc" strokeWidth="1.25" opacity=".9">
            {(left
              ? [
                  "M-12 131c90 14 107 74 167 97 75 29 90-18 180 3",
                  "M-26 153c94 9 111 68 173 95 75 33 128-21 206 9",
                  "M-25 174c82 10 107 68 167 98 70 34 129-17 202 10",
                  "M-22 197c75 5 104 73 177 102 73 28 128-15 190 5",
                  "M-28 343c74 11 51 66 132 100",
                  "M-20 362c70 16 48 66 109 90",
                  "M-30 389c53 7 50 48 85 69",
                  "M114 38c-24 55 46 74 69 111 20 31 7 62 68 72",
                  "M137 38c-22 49 43 67 62 99 20 35 10 53 71 69",
                ]
              : [
                  "M177 104c91 28 79 100 171 118 45 9 71 2 116-6",
                  "M156 116c100 29 77 105 190 128 44 9 79 0 118-9",
                  "M134 133c105 27 88 114 208 135 43 7 81-2 125-12",
                  "M102 145c127 22 115 125 233 147 49 9 86-2 135-13",
                  "M65 160c127 5 133 130 260 154 53 10 97-2 145-14",
                  "M305-9c-63 53-18 110 43 116 56 6 84-33 121-14",
                  "M325-8c-60 53-16 101 39 93 43-6 76-33 104-17",
                  "M377 374c13-30 45-46 88-44",
                  "M393 392c12-27 44-41 77-40",
                ]
            ).map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
        </g>
        {left ? (
          <path
            d="M-30 294c60 2 101 12 156-44 33-34 68-45 87-25 28 30-16 62-40 44-22-17-16-54 34-79 31-15 69-21 115-13"
            stroke="#73a8ed"
            strokeWidth="1.6"
            strokeDasharray="3 7"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M123 307c56-29 109-9 137-34 37-33 4-107 45-129 39-20 74-3 146 46"
            stroke="#73a8ed"
            strokeWidth="1.6"
            strokeDasharray="3 7"
            strokeLinecap="round"
          />
        )}
        {left ? (
          <circle cx="126" cy="250" r="4" fill="#7eaeef" stroke="white" strokeWidth="2" />
        ) : (
          <circle cx="260" cy="273" r="4" fill="#7eaeef" stroke="white" strokeWidth="2" />
        )}
      </svg>
      {left ? (
        <>
          <span className="map-icon map-pin">
            <MapPin size={22} />
          </span>
          <span className="map-coordinate">38°43′ N</span>
        </>
      ) : (
        <>
          <span className="map-icon map-plane">
            <Plane size={23} />
          </span>
          <span className="map-star">
            <Star size={18} />
          </span>
          <span className="map-coordinate">09°08′ W</span>
        </>
      )}
    </div>
  );
}

export function PreviewMap() {
  return (
    <div className="preview-art" aria-hidden="true">
      <div className="preview-blob" />
      <div className="preview-window">
        <div className="preview-top">
          <div className="lights">
            <i />
            <i />
            <i />
          </div>
          <span>
            <MapPin size={11} /> Lisboa, Portugal
          </span>
          <span />
        </div>
        <div className="preview-body">
          <div className="mini-map">
            <svg viewBox="0 0 200 155" preserveAspectRatio="none" fill="none">
              <rect width="200" height="155" fill="#e9f4ff" />
              <path
                d="M0 13 57 0h143v97l-24 6-11-8-29 18-18-6-20 23-32-4-11 29H0Z"
                fill="#f6fafd"
              />
              <g stroke="#dae7f5" strokeWidth="2">
                <path d="m-10 72 116 83M-10 45l133 94M-10 18l150 103M4 0l157 105M46 0l141 103M82 0l120 78M7 146 116 0M34 153 146 0M78 141 180 0M109 128 200 20M0 114 89 0M0 76 65 0" />
              </g>
              <path
                d="M44 110 75 65l35 21 24-45 24 12"
                stroke="#608df0"
                strokeWidth="2"
                strokeDasharray="3 4"
              />
              <circle cx="44" cy="110" r="4" fill="#3263e9" stroke="white" strokeWidth="2" />
              <circle cx="110" cy="86" r="4" fill="#3263e9" stroke="white" strokeWidth="2" />
              <circle cx="158" cy="53" r="4" fill="#3263e9" stroke="white" strokeWidth="2" />
            </svg>
            <div className="mini-pin">
              <MapPin size={17} />
            </div>
          </div>
          <div className="mini-list">
            <b>Seu plano de viagem</b>
            <div>
              <i>
                <BedDouble size={13} />
              </i>
              <span>
                Hospedagem<em>Onde ficar</em>
              </span>
            </div>
            <div>
              <i>
                <Compass size={13} />
              </i>
              <span>
                Atrações<em>O que visitar</em>
              </span>
            </div>
            <div>
              <i>
                <Route size={13} />
              </i>
              <span>
                Roteiro<em>Como aproveitar</em>
              </span>
            </div>
          </div>
        </div>
      </div>
      <span className="preview-float">
        <Compass size={26} />
      </span>
      <span className="preview-spark">✦</span>
    </div>
  );
}
