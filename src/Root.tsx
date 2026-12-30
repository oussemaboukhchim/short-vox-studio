import {abuDoc} from './episodes/02-long-01/AbuDoc';
import {khalidDocumentaryV2} from './episodes/01-long-01/KhalidDocumentaryV2';
import {khalidVoxOpeningV2} from './episodes/01-long-01/KhalidVoxOpeningV2';
import {khalidDocumentary} from './episodes/01-long-01/Khalid';
import type {ComponentType} from 'react';
import {Composition} from 'remotion';
import {starterShort} from './episodes/starter-demo/StarterShort';
import {voxThreeDemo} from './episodes/starter-demo/VoxThreeDemo';
import {shortMusabMother} from './episodes/09-short-04/ShortMusabMother';
import {uhudStandard} from './episodes/09-short-06/UhudStandard';
import {musabAbyssinia} from './episodes/09-short-02/MusabAbyssinia';
import {khalidReturns} from './episodes/01-short-03/KhalidReturns';
import {khalidWill} from './episodes/01-short-08/KhalidWill';
import {abuDharrProclamation} from './episodes/02-short-01/AbuDharrProclamation';
import {ghifarAndAslam} from './episodes/02-short-02/GhifarAndAslam';
import {zamzamThirtyNights} from './episodes/02-short-03/ZamzamThirtyNights';
import {abuDharrTwoTribes} from './episodes/02-short-04/AbuDharrTwoTribes';
import {journeyToHear} from './episodes/02-short-05/JourneyToHear';
import {abbasIntervenes} from './episodes/02-short-06/AbbasIntervenes';
import {abuDharrAtRabadha} from './episodes/02-short-07/AbuDharrAtRabadha';
import {khalidSeeksAmmar} from './episodes/03-short-01/KhalidSeeksAmmar';
import {salmanSharesTheMeal} from './episodes/05-short-01/SalmanSharesTheMeal';
import {saadAndHisMother} from './episodes/06-short-01/SaadAndHisMother';
import {saadAndHisMotherQuran} from './episodes/06-short-01-quran/SaadAndHisMotherQuran';
import {ibnUmarLong} from './episodes/07-long-01/IbnUmarLong';
import {ibnUmarNightPrayer} from './episodes/07-short-01/IbnUmarNightPrayer';
import {ibnUmarMarket} from './episodes/07-short-02/IbnUmarMarket';
import {ibnUmarRefusal} from './episodes/07-short-03/IbnUmarRefusal';
import {bilalStoodFirm} from './episodes/08-short-01/BilalStoodFirm';
import {bilalAtBadr} from './episodes/08-short-02/BilalAtBadr';
import {bilalAtTheKaaba} from './episodes/08-short-03/BilalAtTheKaaba';
import {bilalInAlSham} from './episodes/08-short-04/BilalInAlSham';
import {ibnMasudAtTheMaqam} from './episodes/10-short-01/IbnMasudAtTheMaqam';
import {ibnMasudRecites} from './episodes/10-short-02/IbnMasudRecites';
import {arak} from './episodes/10-short-03/Arak';
import {mutaBanner} from './episodes/01-short-02/MutaBanner';
import {khalidConversion} from './episodes/01-short-01/KhalidConversion';
import {jafarNegus} from './episodes/15-long-01/JafarNegus';

export type Episode = {
  id: string;
  component: ComponentType;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
};

// Register every new Short (1080x1920) or Long Video (1920x1080) here.
export const episodes: Episode[] = [starterShort, shortMusabMother, uhudStandard, musabAbyssinia, khalidConversion, mutaBanner, khalidReturns, khalidWill, abuDharrProclamation, ghifarAndAslam, zamzamThirtyNights, abuDharrTwoTribes, journeyToHear, abbasIntervenes, abuDharrAtRabadha, khalidSeeksAmmar, salmanSharesTheMeal, saadAndHisMother, saadAndHisMotherQuran, ibnUmarLong, ibnUmarNightPrayer, ibnUmarMarket, ibnUmarRefusal, bilalStoodFirm, bilalAtBadr, bilalAtTheKaaba, bilalInAlSham, ibnMasudAtTheMaqam, ibnMasudRecites, arak, jafarNegus, khalidDocumentary, khalidVoxOpeningV2, khalidDocumentaryV2, abuDoc];

export const RemotionRoot: React.FC = () => (
  <>
    <Composition {...voxThreeDemo} />
    {episodes.map((ep) => (
      <Composition
        key={ep.id}
        id={ep.id}
        component={ep.component}
        width={ep.width}
        height={ep.height}
        fps={ep.fps}
        durationInFrames={ep.durationInFrames}
      />
    ))}
  </>
);
