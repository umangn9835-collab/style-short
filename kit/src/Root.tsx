import React from 'react';
import { Composition } from 'remotion';
import { FilmPlayer, FilmProps } from './Film';
import { FILMS } from './films';
import { Frozen2D, FROZEN2D_FRAMES } from './films/frozen2d/Frozen2D';

// One 9x16 composition per film, 30 fps, as long as its narration.
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Frozen2D"
      component={Frozen2D}
      durationInFrames={FROZEN2D_FRAMES}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ audio: true }}
    />
    {FILMS.map((f) => (
      <Composition
        key={f.id}
        id={f.id}
        component={FilmPlayer}
        durationInFrames={Math.round(f.duration * 30)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ film: f.id, quality: 0, scale: 1, captions: true, audio: false } as FilmProps}
      />
    ))}
  </>
);
