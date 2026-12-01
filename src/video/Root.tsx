import React from 'react';
import { Composition } from 'remotion';
import { EpisodeComposition } from './EpisodeComposition';
import * as ep01 from './choreography/ep01';
import * as ep03 from './choreography/ep03';
import { BernissartShort } from './bernissart/Bernissart';
import { TOTAL as BERNISSART_TOTAL } from './bernissart/story';
import { SpikeShort } from './spike/Spike';
import { ToesShort } from './toes/Toes';
import { TOTAL as TOES_TOTAL } from './toes/story';
import { TOTAL as SPIKE_TOTAL } from './spike/story';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Ep01TrexVsTriceratops"
      component={EpisodeComposition}
      durationInFrames={ep01.DURATION}
      fps={ep01.FPS}
      width={1080}
      height={1920}
      defaultProps={{ showSafeZones: false, episode: 'ep01' as const }}
    />
    <Composition
      id="Ep03Spinosaurus"
      component={EpisodeComposition}
      durationInFrames={ep03.DURATION}
      fps={ep03.FPS}
      width={1080}
      height={1920}
      defaultProps={{ showSafeZones: false, episode: 'ep03' as const }}
    />
    <Composition id="BernissartShort" component={BernissartShort} durationInFrames={BERNISSART_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="SpikeShort" component={SpikeShort} durationInFrames={SPIKE_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="ToesShort" component={ToesShort} durationInFrames={TOES_TOTAL} fps={30} width={1080} height={1920} />
  </>
);
