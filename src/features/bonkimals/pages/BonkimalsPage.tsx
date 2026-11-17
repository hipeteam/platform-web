import React from 'react';
import { BonkimalsGame } from '../components/BonkimalsGame';
import { useSearchParams } from 'react-router-dom';

export const BonkimalsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  
  const roomCode = searchParams.get('room') || '';
  const playerName = searchParams.get('name') || '';
  const plushieType = searchParams.get('plushie') || 'bunny';
  const isGuest = searchParams.get('guest') !== 'false';

  return (
    <BonkimalsGame
      roomCode={roomCode}
      playerName={playerName}
      plushieType={plushieType}
      isGuest={isGuest}
    />
  );
};

export default BonkimalsPage;