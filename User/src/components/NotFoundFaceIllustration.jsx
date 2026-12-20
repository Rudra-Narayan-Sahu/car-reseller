/*
 * From Uiverse.io by preet_7613 - https://uiverse.io/preet_7613/new-cougar-63
 * MIT License, Copyright (c) preet_7613 (Preet)
 */

import './NotFoundFaceIllustration.css';

export function NotFoundFaceIllustration({ className = '' }) {
  return (
    <div className={`mahaveer-face-container ${className}`.trim()} aria-hidden="true">
      <svg className="mahaveer-face" viewBox="0 0 320 380">
        <g
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="25"
        >
          <g className="mahaveer-face__eyes" transform="translate(0,112.5)">
            <g transform="translate(15,0)">
              <polyline className="mahaveer-face__eye-lid" points="37,0 0,120 75,120" />
              <polyline
                className="mahaveer-face__pupil"
                points="55,120 55,155"
                strokeDasharray="35 35"
              />
            </g>
            <g transform="translate(230,0)">
              <polyline className="mahaveer-face__eye-lid" points="37,0 0,120 75,120" />
              <polyline
                className="mahaveer-face__pupil"
                points="55,120 55,155"
                strokeDasharray="35 35"
              />
            </g>
          </g>
          <rect
            className="mahaveer-face__nose"
            x="132.5"
            y="112.5"
            width="55"
            height="155"
            rx="4"
            ry="4"
          />
          <g transform="translate(65,334)" strokeDasharray="102 102">
            <path className="mahaveer-face__mouth-left" d="M 0 30 C 0 30 40 0 95 0" />
            <path className="mahaveer-face__mouth-right" d="M 95 0 C 150 0 190 30 190 30" />
          </g>
        </g>
      </svg>
    </div>
  );
}
