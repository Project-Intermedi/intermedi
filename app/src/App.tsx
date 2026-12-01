import { useState, useCallback, useEffect, useRef } from 'react';
import { medicineLocation, readMedicineLocation } from './medicineLocation';
import { NavigationContext } from './context/NavigationContext';
import type { ScreenName, NavParams, StackEntry } from './types';

import SplashScreen from './screens/SplashScreen';
import HomeScreen from './screens/HomeScreen';
import CameraScreen from './screens/CameraScreen';
import AIAnalysisScreen from './screens/AIAnalysisScreen';
import PrescriptionReviewScreen from './screens/PrescriptionReviewScreen';
import RegistrationCompleteScreen from './screens/RegistrationCompleteScreen';
import IntegratedManagementScreen from './screens/IntegratedManagementScreen';
import SafetyDetailScreen from './screens/SafetyDetailScreen';
import SafetyPreviewScreen from './screens/SafetyPreviewScreen';
import PrescriptionDetailScreen from './screens/PrescriptionDetailScreen';
import MedicationDetailScreen from './screens/MedicationDetailScreen';
import LegacyMedicationDetailScreen from './screens/LegacyMedicationDetailScreen';
import MedicationSearchScreen from './screens/MedicationSearchScreen';
import PillAppearanceSearchScreen from './screens/PillAppearanceSearchScreen';
import { PillResultsRoute, PillDetailRoute } from './features/pill-search/screens/PillSearchRoutes';
import HelpScreen from './screens/HelpScreen';
import SupplementManagementScreen from './screens/SupplementManagementScreen';
import PrescriptionEditScreen from './screens/PrescriptionEditScreen';

function Screen({ entry, dir }: { entry: StackEntry; dir: 'forward' | 'back' }) {
  const cls = dir === 'forward' ? 'screen-forward' : 'screen-back';
  const inner = (() => {
    switch (entry.screen) {
      case 'home':                    return <HomeScreen />;
      case 'camera':                  return <CameraScreen />;
      case 'ai-analysis':             return <AIAnalysisScreen />;
      case 'prescription-review':     return <PrescriptionReviewScreen />;
      case 'registration-complete':   return <RegistrationCompleteScreen />;
      case 'integrated-management':   return <IntegratedManagementScreen />;
      case 'safety-detail':           return <SafetyDetailScreen />;
      case 'safety-preview':          return <SafetyPreviewScreen />;
      case 'prescription-detail':     return <PrescriptionDetailScreen />;
      case 'medication-detail':       return <MedicationDetailScreen />;
      case 'legacy-medication-detail': return <LegacyMedicationDetailScreen />;
      case 'medication-search':       return <MedicationSearchScreen />;
      case 'pill-appearance-search':  return <PillAppearanceSearchScreen />;
      case 'pill-search-results':     return <PillResultsRoute />;
      case 'pill-search-detail':      return <PillDetailRoute />;
      case 'help':                    return <HelpScreen />;
      case 'supplement-management':   return <SupplementManagementScreen />;
      case 'prescription-edit':       return <PrescriptionEditScreen />;
      default:                        return <HomeScreen />;
    }
  })();
  return (
    <div className={`app-screen h-full ${cls}`}>
      {inner}
    </div>
  );
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  const [stack, setStack] = useState<StackEntry[]>(() => {
    const params = readMedicineLocation(window.location);
    return params ? [{ screen: 'home' }, { screen: 'medication-detail', params }] : [{ screen: 'home' }];
  });
  const browserEntries = useRef(new Map<string, StackEntry[]>());
  const [dir,   setDir]   = useState<'forward' | 'back'>('forward');
  const [tick,  setTick]  = useState(0);

  const current = stack[stack.length - 1];

  useEffect(() => {
    const onPopState = () => {
      const params = readMedicineLocation(window.location);
      const saved = browserEntries.current.get(window.history.state?.medicineEntry);
      setDir(params ? 'forward' : 'back');
      setStack(previous => {
        if (params) return saved ?? [{ screen: 'home' }, { screen: 'medication-detail', params }];
        return previous.at(-1)?.screen === 'medication-detail' ? previous.slice(0, -1) : previous;
      });
      setTick(t => t + 1);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((screen: ScreenName, params?: NavParams) => {
    const next: StackEntry[] = [...stack, { screen, params: params ?? {} }];
    if (screen === 'medication-detail' && params?.medicine) {
      const entry = crypto.randomUUID();
      browserEntries.current.set(entry, next);
      window.history.pushState({ medicineEntry: entry }, '', medicineLocation(params.medicine));
    }
    setDir('forward');
    setStack(next);
    setTick(t => t + 1);
  }, [stack]);

  const goBack = useCallback(() => {
    if (stack.length <= 1) return;
    if (current.screen === 'medication-detail') {
      if (window.history.state?.medicineEntry) {
        window.history.back();
        return;
      }
      window.history.replaceState(null, '', '/');
    }
    setDir('back');
    setStack(previous => previous.slice(0, -1));
    setTick(t => t + 1);
  }, [current.screen, stack.length]);

  return (
    <div className="app-viewport flex items-center justify-center overflow-hidden bg-[#D4E4DB]">
      <div className="app-frame relative w-full max-w-[430px] h-full max-h-[932px] bg-white overflow-hidden shadow-2xl">
        {!splashDone ? (
          <SplashScreen onDone={() => setSplashDone(true)} />
        ) : (
          <NavigationContext.Provider value={{ navigate, goBack, params: current.params ?? {} }}>
            <Screen key={tick} entry={current} dir={dir} />
          </NavigationContext.Provider>
        )}
      </div>
    </div>
  );
}
