/** Móc nối Lõi với Preact: dùng trong giao diện các module. */
import { useEffect, useState } from 'preact/hooks';
import { current, onRoute, type Match } from './router';
import { on, type CoreEvents, type EventName } from './events';
import { getSettings, type Settings } from './settings';
import { isOn, type FlagName } from './flags';

/** Màn hình hiện tại, tự cập nhật khi đổi. */
export function useRoute<T = unknown>(): Match<T> | null {
  const [m, setM] = useState(() => current<T>());
  useEffect(() => onRoute((x) => setM(x as Match<T> | null)), []);
  return m;
}

export function useSettings(): Settings {
  const [s, setS] = useState(getSettings);
  useEffect(() => on('settings:changed', () => setS(getSettings())), []);
  return s;
}

export function useFlag(name: FlagName): boolean {
  const [v, setV] = useState(() => isOn(name));
  useEffect(() => on('settings:changed', () => setV(isOn(name))), [name]);
  return v;
}

export function useEvent<K extends EventName>(name: K, fn: (p: CoreEvents[K]) => void): void {
  useEffect(() => on(name, fn), [name, fn]);
}
